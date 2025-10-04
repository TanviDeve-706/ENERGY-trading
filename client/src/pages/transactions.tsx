import Header from "@/components/layout/header";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/context/AuthContext";
import { ArrowUpRight, ArrowDownLeft, Clock, CheckCircle, XCircle } from "lucide-react";
import type { EnergyTransaction } from "@shared/schema";
import { motion } from "framer-motion";

export default function Transactions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  const { data: transactionsData, isLoading } = useQuery<{ transactions: EnergyTransaction[] }>({
    queryKey: ['/api/transactions'],
  });

  const transactions = transactionsData?.transactions || [];

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest('PATCH', `/api/transactions/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications', user?.id] });
      toast({ title: "Transaction updated successfully" });
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="w-4 h-4 text-primary" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4 text-accent" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'default' as const;
      case 'failed':
        return 'destructive' as const;
      default:
        return 'secondary' as const;
    }
  };

  return (
    <div>
      <Header 
        title="Transaction History"
        subtitle="View your complete energy trading transaction history"
      />

      <div className="px-8 py-6">
        <Card>
          <CardHeader>
            <CardTitle data-testid="text-transactions-title">All Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg" data-testid="text-no-transactions">No transactions found.</p>
                <p className="text-sm text-muted-foreground mt-2">Your energy trading transactions will appear here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                    data-testid={`transaction-${transaction.id}`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        {transaction.sellerId === user?.id ? <ArrowDownLeft className="w-5 h-5 text-secondary" /> : <ArrowUpRight className="w-5 h-5 text-primary" />}
                      </div>
                      <div>
                        <p className="font-medium text-foreground" data-testid={`text-transaction-type-${transaction.id}`}>
                          {transaction.sellerId === user?.id ? "Sell Order" : "Buy Order"}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-transaction-time-${transaction.id}`}>
                          {new Date(transaction.createdAt!).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="font-medium text-foreground" data-testid={`text-transaction-amount-${transaction.id}`}>
                          {transaction.energyAmount} kWh
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-transaction-price-${transaction.id}`}>
                          {transaction.totalPrice} ETH
                        </p>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(transaction.status!)}
                        <Badge variant={getStatusBadgeVariant(transaction.status!)} data-testid={`badge-transaction-status-${transaction.id}`}>
                          {transaction.status}
                        </Badge>
                        
                        {transaction.status === "pending" && transaction.sellerId === user?.id && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => updateStatusMutation.mutate({ id: transaction.id, status: "confirmed" })}
                              disabled={updateStatusMutation.isPending}
                              data-testid={`button-confirm-${transaction.id}`}
                            >
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => updateStatusMutation.mutate({ id: transaction.id, status: "rejected" })}
                              disabled={updateStatusMutation.isPending}
                              data-testid={`button-reject-${transaction.id}`}
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
