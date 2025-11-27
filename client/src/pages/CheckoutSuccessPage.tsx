import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  CheckCircle2,
  Package,
  Truck,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
  XCircle,
  Clock,
  Sparkles,
  Heart
} from "lucide-react";
import { useLocation, useSearch } from "wouter";
import { trackPurchase } from "@/lib/metaPixel";

import productImage from "@assets/impressora6_1764205491632.png";

type PaymentStatus = 'loading' | 'succeeded' | 'processing' | 'failed' | 'requires_action';

export default function CheckoutSuccessPage() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const [orderInfo, setOrderInfo] = useState<any>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('loading');
  const purchaseTrackedRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const sessionId = params.get('session_id');
    const pixPaymentId = params.get('pix_payment_id');
    const paymentIntent = params.get('payment_intent');
    
    if (sessionId) {
      fetch(`/api/checkout/session/${sessionId}`)
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch');
          return res.json();
        })
        .then(data => {
          setOrderInfo(data);
          if (data.status === 'paid') {
            setPaymentStatus('succeeded');
          } else {
            setPaymentStatus('processing');
          }
        })
        .catch(() => setPaymentStatus('failed'));
    } else if (pixPaymentId) {
      fetch(`/api/pix/status/${pixPaymentId}`)
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch');
          return res.json();
        })
        .then(data => {
          if (data.success) {
            setOrderInfo({
              paymentMethod: 'pix',
              amountTotal: data.amount * 100,
              status: data.status,
            });
            if (data.status === 'paid' || data.status === 'approved') {
              setPaymentStatus('succeeded');
            } else {
              setPaymentStatus('processing');
            }
          } else {
            setPaymentStatus('failed');
          }
        })
        .catch(() => setPaymentStatus('failed'));
    } else if (paymentIntent) {
      fetch(`/api/checkout/payment-intent/${paymentIntent}`)
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch');
          return res.json();
        })
        .then(data => {
          setOrderInfo({
            paymentMethod: 'card',
            amountTotal: data.amountTotal,
            status: data.status,
          });
          if (data.status === 'succeeded') {
            setPaymentStatus('succeeded');
          } else if (data.status === 'processing') {
            setPaymentStatus('processing');
          } else if (data.status === 'requires_action') {
            setPaymentStatus('requires_action');
          } else {
            setPaymentStatus('failed');
          }
        })
        .catch(() => setPaymentStatus('failed'));
    } else {
      setPaymentStatus('failed');
    }
  }, [searchString]);

  useEffect(() => {
    if (paymentStatus === 'succeeded' && orderInfo && !purchaseTrackedRef.current) {
      purchaseTrackedRef.current = true;
      const valueInReais = orderInfo.amountTotal ? orderInfo.amountTotal / 100 : 19.97;
      trackPurchase(valueInReais, 'impressora_termica', 'iDPRT MT610 - Impressora Térmica Inkless');
    }
  }, [paymentStatus, orderInfo]);

  if (paymentStatus === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-400 mx-auto mb-4" />
          <p className="text-muted-foreground">Verificando seu pagamento...</p>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'failed') {
    return (
      <div className="min-h-screen bg-background overflow-x-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-lg mx-auto px-4 py-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center mb-8"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center"
            >
              <XCircle className="w-12 h-12 text-red-400" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl sm:text-3xl font-bold mb-2"
            >
              Pagamento <span className="text-red-400">Não Confirmado</span>
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-muted-foreground"
            >
              Houve um problema com seu pagamento.
            </motion.p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                  <AlertCircle className="w-6 h-6 text-red-400 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">O pagamento não foi processado</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Verifique os dados do seu cartão ou tente novamente com outro método de pagamento.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-center space-y-3"
          >
            <Button
              onClick={() => navigate("/checkout")}
              className="gradient-bg glow-effect text-white font-bold"
              data-testid="button-retry"
            >
              Tentar Novamente
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <div>
              <Button
                variant="ghost"
                onClick={() => navigate("/")}
                data-testid="button-back-home"
              >
                Voltar para a Loja
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'processing' || paymentStatus === 'requires_action') {
    return (
      <div className="min-h-screen bg-background overflow-x-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-lg mx-auto px-4 py-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center mb-8"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-20 h-20 mx-auto mb-6 rounded-full bg-yellow-500/20 flex items-center justify-center"
            >
              <Loader2 className="w-12 h-12 text-yellow-400 animate-spin" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl sm:text-3xl font-bold mb-2"
            >
              Pagamento em <span className="text-yellow-400">Processamento</span>
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-muted-foreground"
            >
              Aguarde enquanto confirmamos seu pagamento.
            </motion.p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                  <AlertCircle className="w-6 h-6 text-yellow-400 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Seu pagamento está sendo processado</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Você receberá uma confirmação por e-mail assim que o pagamento for aprovado.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-center"
          >
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              data-testid="button-back-home"
            >
              Voltar para a Loja
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/3 right-0 w-[400px] h-[400px] bg-pink-500/15 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-green-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-orange-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
            className="relative w-24 h-24 mx-auto mb-6"
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 blur-xl opacity-50 animate-pulse" />
            <div className="relative w-full h-full rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shadow-2xl">
              <CheckCircle2 className="w-14 h-14 text-white" />
            </div>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 }}
              className="absolute -top-1 -right-1"
            >
              <Sparkles className="w-6 h-6 text-yellow-400" />
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h1 className="text-3xl sm:text-4xl font-bold mb-3" data-testid="text-thank-you-title">
              <span className="gradient-text">Obrigado</span> pela sua compra!
            </h1>
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
              <p>Seu pedido foi confirmado com sucesso</p>
              <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="mb-6 overflow-hidden border-2 border-purple-500/20">
            <div className="h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500" />
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-6 items-center mb-8">
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="relative"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/30 to-pink-500/30 rounded-2xl blur-xl" />
                  <div className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center overflow-hidden border border-purple-500/30 shadow-xl">
                    <img 
                      src={productImage} 
                      alt="Impressora Térmica Portátil" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                </motion.div>
                <div className="text-center sm:text-left flex-1">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                  >
                    <span className="inline-block px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-medium mb-2">
                      Pagamento Confirmado
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold mb-1">
                      iDPRT MT610
                    </h2>
                    <p className="text-muted-foreground mb-2">
                      Impressora Térmica Inkless
                    </p>
                    <p className="text-2xl font-bold gradient-text">
                      {orderInfo?.amountTotal 
                        ? `R$ ${(orderInfo.amountTotal / 100).toFixed(2).replace('.', ',')}`
                        : 'R$ 19,97'
                      }
                    </p>
                  </motion.div>
                </div>
              </div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="p-5 rounded-xl bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-orange-500/10 border border-purple-500/20"
                data-testid="card-email-tracking"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-lg">
                    <Mail className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">
                      Fique de olho no seu e-mail!
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed" data-testid="text-tracking-message">
                      A <span className="text-pink-400 font-semibold">Emilly</span> irá enviar o <span className="text-purple-400 font-semibold">código de rastreio</span> do seu pedido assim que ele for despachado. Você receberá todas as atualizações diretamente no seu e-mail.
                    </p>
                  </div>
                </div>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="space-y-4"
        >
          <Card data-testid="card-delivery-info">
            <CardContent className="py-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center border border-blue-500/30">
                  <Truck className="w-7 h-7 text-blue-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-base">Entrega Expressa</h3>
                  <p className="text-sm text-muted-foreground" data-testid="text-delivery-time">
                    Seu produto será entregue em até <span className="text-green-400 font-bold">7 dias úteis</span>
                  </p>
                </div>
                <div className="hidden sm:flex items-center gap-1 text-green-400">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-medium">7 dias</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center border border-orange-500/30">
                  <Package className="w-7 h-7 text-orange-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-base">Frete Grátis</h3>
                  <p className="text-sm text-muted-foreground">
                    Enviamos para todo o Brasil sem custo adicional
                  </p>
                </div>
                <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 text-xs font-medium">
                  Grátis
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="mt-8 text-center"
        >
          <Button
            onClick={() => navigate("/")}
            size="lg"
            className="gradient-bg glow-effect text-white font-bold px-8 py-6 text-base hover:scale-[1.02] transition-transform"
            data-testid="button-back-home"
          >
            Voltar para a Loja
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
            className="mt-6 text-sm text-muted-foreground flex items-center justify-center gap-2"
          >
            <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
            Obrigado por confiar na Emilly Achadinhos
            <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
