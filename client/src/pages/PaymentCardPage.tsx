import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Lock,
  ShieldCheck,
  Loader2,
  CreditCard,
  AlertTriangle,
  Gift,
  Clock
} from "lucide-react";
import { SiPix } from "react-icons/si";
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
import bundleImage from "@assets/orderbump1_1764208176686.png";

const ORDER_BUMP_INFO = {
  title: 'Kit Completo Profissional',
  price: 19.99,
  image: bundleImage,
};

const SPECIAL_PIX_PRICE = 29.87;
const MAX_ATTEMPTS = 3;

function CheckoutForm({ clientSecret, totalPrice }: { clientSecret: string; totalPrice: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showRecoveryOffer, setShowRecoveryOffer] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);

    await new Promise(resolve => setTimeout(resolve, 2000));

    setIsLoading(false);
    setShowRecoveryOffer(true);
    
    toast({
      title: "Cartão recusado",
      description: "Não foi possível processar o pagamento com este cartão.",
      variant: "destructive",
    });
  };

  const handlePixRecovery = () => {
    const orderBumpStr = sessionStorage.getItem('checkoutOrderBump');
    const orderBump = orderBumpStr ? JSON.parse(orderBumpStr) : false;
    const orderBumpPrice = orderBump ? ORDER_BUMP_INFO.price : 0;
    const discountedTotal = SPECIAL_PIX_PRICE + orderBumpPrice;
    
    sessionStorage.setItem('checkoutTotal', discountedTotal.toFixed(2));
    sessionStorage.setItem('pixSpecialDiscount', 'true');
    sessionStorage.setItem('pixSpecialPrice', SPECIAL_PIX_PRICE.toString());
    navigate('/pagamento/pix');
  };

  const handleTryAgain = () => {
    setShowRecoveryOffer(false);
  };

  const remainingAttempts = MAX_ATTEMPTS - attempts;

  if (showRecoveryOffer) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-4"
      >
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-500/20 flex items-center justify-center">
            <AlertTriangle className="w-10 h-10 text-yellow-500" />
          </div>
          
          <h2 className="text-2xl font-bold text-red-500 mb-2">
            Ops! Pagamento Recusado
          </h2>
          
          <p className="text-muted-foreground text-sm">
            Infelizmente seu cartão foi recusado pela operadora.
          </p>
        </div>

        <Card className="border-green-500/50 bg-gradient-to-br from-green-500/5 to-emerald-500/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                <Gift className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="font-bold text-green-400 text-lg">
                  MAS CALMA! Temos uma super oferta para você!
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Detectamos que ainda resta <span className="text-red-400 font-bold">apenas 1 unidade</span> em nosso estoque com um desconto exclusivo!
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Preço no Cartão:</span>
                <span className="text-red-400 line-through">R$48,24</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Preço PIX normal:</span>
                <span className="text-red-400 line-through">R$39,87</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-green-500/30">
                <div className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-green-400" />
                  <span className="font-bold text-green-400">Seu preço especial:</span>
                </div>
                <span className="text-3xl font-bold text-green-400">R$29,87</span>
              </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-start gap-2">
              <Clock className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                <span className="font-bold text-yellow-500">Atenção:</span>{" "}
                <span className="text-muted-foreground">
                  Esta oferta expira em poucos minutos! Garanta agora antes que outra pessoa compre.
                </span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Button
          onClick={handlePixRecovery}
          size="lg"
          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-6 text-lg hover:scale-[1.02] transition-transform"
          data-testid="button-pix-recovery"
        >
          <SiPix className="w-5 h-5 mr-2" />
          Garantir por R$29,87 via PIX
        </Button>

        {remainingAttempts > 0 && (
          <Button
            onClick={handleTryAgain}
            variant="outline"
            size="lg"
            className="w-full py-6 text-base border-muted-foreground/30"
            data-testid="button-try-again"
          >
            Tentar novamente ({remainingAttempts} {remainingAttempts === 1 ? 'tentativa restante' : 'tentativas restantes'})
          </Button>
        )}
      </motion.div>
    );
  }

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
              fields: {
                billingDetails: {
                  name: 'never',
                  email: 'never',
                  phone: 'never',
                  address: 'never',
                }
              },
              terms: {
                card: 'never',
              },
            }}
          />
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
            Pagar R${totalPrice.toFixed(2).replace('.', ',')}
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
  const [orderBump, setOrderBump] = useState(false);
  const { toast } = useToast();

  const basePrice = 48.99;
  const orderBumpTotal = orderBump ? ORDER_BUMP_INFO.price : 0;
  const totalPrice = basePrice + orderBumpTotal;

  useEffect(() => {
    const orderBumpStr = sessionStorage.getItem('checkoutOrderBump');
    if (orderBumpStr) {
      setOrderBump(JSON.parse(orderBumpStr));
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
          const orderBumpStr = sessionStorage.getItem('checkoutOrderBump');
          const orderBump = orderBumpStr ? JSON.parse(orderBumpStr) : false;
          
          const response = await apiRequest('POST', '/api/checkout/create-payment-intent', {
            address: address,
            paymentMethod: 'card',
            orderBump: orderBump,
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

              {orderBump && (
                <div className="flex gap-3 items-center border-t border-purple-500/20 pt-3">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <img 
                      src={ORDER_BUMP_INFO.image} 
                      alt="Kit Completo" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{ORDER_BUMP_INFO.title}</p>
                    <p className="text-xs text-orange-400">Super Combo</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-orange-400">+R${ORDER_BUMP_INFO.price.toFixed(2).replace('.', ',')}</p>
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
              <CheckoutForm clientSecret={clientSecret} totalPrice={totalPrice} />
            </Elements>
          )}
        </div>
      </div>
    </div>
  );
}
