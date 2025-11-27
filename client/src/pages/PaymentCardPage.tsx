import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Lock,
  ShieldCheck,
  Loader2,
  CreditCard
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { trackPurchase } from "@/lib/metaPixel";

import productImage from "@assets/impressora6_1764205491632.png";
import papelTermicoImage from "@assets/impressora3_1764205491637.png";

const ORDER_BUMP_INFO = {
  papelTermico: {
    title: '50 Folhas Papel Térmico A4',
    price: 14.90,
    image: papelTermicoImage,
  },
  duasImpressoras: {
    title: '1 Impressora Extra',
    price: 49.99,
    image: productImage,
  },
};

interface OrderBumps {
  papelTermico: boolean;
  duasImpressoras: boolean;
}

function CheckoutForm({ clientSecret }: { clientSecret: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/success`,
      },
      redirect: "if_required",
    });

    if (error) {
      setErrorMessage(error.message || "Ocorreu um erro no pagamento.");
      toast({
        title: "Erro no pagamento",
        description: error.message || "Ocorreu um erro ao processar o pagamento.",
        variant: "destructive",
      });
      setIsLoading(false);
    } else if (paymentIntent && paymentIntent.status === "succeeded") {
      toast({
        title: "Pagamento confirmado!",
        description: "Seu pedido foi processado com sucesso.",
      });
      sessionStorage.setItem('mainPurchaseConfirmed', 'true');
      navigate('/oferta/garrafa');
    } else {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-purple-400" />
            <span className="font-medium">Dados do Cartão</span>
          </div>
          <PaymentElement 
            options={{
              layout: "tabs",
            }}
          />
          {errorMessage && (
            <div className="mt-4 text-sm text-red-500 text-center">
              {errorMessage}
            </div>
          )}
        </CardContent>
      </Card>
      <Button
        type="submit"
        size="lg"
        className="w-full gradient-bg glow-effect text-white font-bold py-6 text-base hover:scale-[1.02] transition-transform"
        disabled={!stripe || isLoading}
        data-testid="button-pay"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Processando...
          </>
        ) : (
          <>
            <Lock className="w-5 h-5 mr-2" />
            Pagar R$48,24
          </>
        )}
      </Button>
      <div className="flex items-center justify-center gap-2 mt-4 text-muted-foreground">
        <ShieldCheck className="w-5 h-5 text-green-400" />
        <span className="text-sm">Pagamento 100% seguro via PagSeguro</span>
      </div>
    </form>
  );
}

export default function PaymentCardPage() {
  const [, navigate] = useLocation();
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [address, setAddress] = useState<any>(null);
  const [orderBumps, setOrderBumps] = useState<OrderBumps>({ papelTermico: false, duasImpressoras: false });
  const { toast } = useToast();

  const basePrice = 48.99;
  const orderBumpsTotal = (orderBumps.papelTermico ? ORDER_BUMP_INFO.papelTermico.price : 0) + 
                          (orderBumps.duasImpressoras ? ORDER_BUMP_INFO.duasImpressoras.price : 0);
  const totalPrice = basePrice + orderBumpsTotal;

  useEffect(() => {
    const orderBumpsStr = sessionStorage.getItem('checkoutOrderBumps');
    if (orderBumpsStr) {
      setOrderBumps(JSON.parse(orderBumpsStr));
    }
  }, []);

  useEffect(() => {
    const totalStr = sessionStorage.getItem('checkoutTotal');
    const total = totalStr ? parseFloat(totalStr) : 48.99;
    trackPurchase(total);
  }, []);

  const { data: stripeConfig, isLoading: isLoadingConfig } = useQuery<{ publishableKey: string }>({
    queryKey: ['/api/stripe/config'],
  });

  useEffect(() => {
    const savedAddress = sessionStorage.getItem('checkoutAddress');
    if (savedAddress) {
      setAddress(JSON.parse(savedAddress));
    } else {
      navigate('/checkout');
    }
  }, [navigate]);

  useEffect(() => {
    if (stripeConfig?.publishableKey) {
      setStripePromise(loadStripe(stripeConfig.publishableKey));
    }
  }, [stripeConfig]);

  useEffect(() => {
    if (address) {
      const createPaymentIntent = async () => {
        try {
          const orderBumpsStr = sessionStorage.getItem('checkoutOrderBumps');
          const orderBumps = orderBumpsStr ? JSON.parse(orderBumpsStr) : {};
          
          const response = await apiRequest('POST', '/api/checkout/create-payment-intent', {
            address: address,
            paymentMethod: 'card',
            orderBumps: orderBumps,
          });
          const data = await response.json();
          setClientSecret(data.clientSecret);
        } catch (error: any) {
          console.error('Error creating payment intent:', error);
          toast({
            title: "Erro",
            description: "Não foi possível iniciar o pagamento. Tente novamente.",
            variant: "destructive",
          });
        }
      };
      createPaymentIntent();
    }
  }, [address, toast]);

  const isLoading = isLoadingConfig || !stripePromise || !clientSecret;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/checkout")}
            className="mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>

          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">
              Pagamento com <span className="gradient-text">Cartão</span>
            </h1>
            <p className="text-muted-foreground text-sm">
              Preencha os dados do seu cartão
            </p>
          </div>
        </motion.div>

        <div className="space-y-4">
          <Card className="mb-4 border-purple-500/30 bg-purple-500/5">
            <CardContent className="pt-4 space-y-3">
              <p className="text-sm font-semibold text-purple-400 mb-2">Resumo do Pedido</p>
              
              <div className="flex gap-3 items-center">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  <img 
                    src={productImage} 
                    alt="Impressora Térmica" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">Impressora Térmica Portátil</p>
                  <p className="text-xs text-muted-foreground">iDPRT MT610 - Inkless</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-purple-400">R$48,99</p>
                </div>
              </div>

              {orderBumps.papelTermico && (
                <div className="flex gap-3 items-center border-t border-purple-500/20 pt-3">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <img 
                      src={ORDER_BUMP_INFO.papelTermico.image} 
                      alt="Papel Térmico" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{ORDER_BUMP_INFO.papelTermico.title}</p>
                    <p className="text-xs text-orange-400">Oferta Especial</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-orange-400">+R${ORDER_BUMP_INFO.papelTermico.price.toFixed(2).replace('.', ',')}</p>
                  </div>
                </div>
              )}

              {orderBumps.duasImpressoras && (
                <div className="flex gap-3 items-center border-t border-purple-500/20 pt-3">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-pink-500/20 to-rose-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <img 
                      src={ORDER_BUMP_INFO.duasImpressoras.image} 
                      alt="Impressora Extra" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{ORDER_BUMP_INFO.duasImpressoras.title}</p>
                    <p className="text-xs text-pink-400">Oferta Especial</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-pink-400">+R${ORDER_BUMP_INFO.duasImpressoras.price.toFixed(2).replace('.', ',')}</p>
                  </div>
                </div>
              )}

              <div className="border-t border-purple-500/30 pt-3 flex justify-between items-center">
                <p className="font-bold">Total <span className="text-xs text-purple-400">(45% OFF)</span></p>
                <div className="text-right">
                  <p className="text-xl font-bold text-purple-400">R${totalPrice.toFixed(2).replace('.', ',')}</p>
                  <p className="text-xs text-muted-foreground line-through">R$159,99</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {isLoading ? (
            <Card>
              <CardContent className="py-12">
                <div className="flex flex-col items-center justify-center">
                  <Loader2 className="w-10 h-10 animate-spin text-purple-400 mb-4" />
                  <p className="text-muted-foreground">Carregando formulário de pagamento...</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme: 'night',
                  variables: {
                    colorPrimary: '#8B5CF6',
                    colorBackground: '#1a1a2e',
                    colorText: '#ffffff',
                    colorDanger: '#ef4444',
                    fontFamily: 'system-ui, sans-serif',
                    borderRadius: '8px',
                  },
                },
              }}
            >
              <CheckoutForm clientSecret={clientSecret} />
            </Elements>
          )}
        </div>
      </div>
    </div>
  );
}
