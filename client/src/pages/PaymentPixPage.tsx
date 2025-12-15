import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Copy,
  Check,
  Clock,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  RefreshCw
} from "lucide-react";
import { SiPix } from "react-icons/si";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { trackPurchase } from "@/lib/metaPixel";

import productImage from "@assets/impressora6_1764205491632.png";
import pixLogo from "@assets/logo_pix_1764041662452.png";
import bundleImage from "@assets/orderbump1_1764208176686.png";

const ORDER_BUMP_INFO = {
  title: 'Kit Completo Profissional',
  price: 19.99,
  image: bundleImage,
};

interface PixPaymentData {
  paymentId: string;
  pixCode: string;
  qrCodeBase64?: string;
  qrCodeUrl?: string;
  amount: number;
}

export default function PaymentPixPage() {
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [pixData, setPixData] = useState<PixPaymentData | null>(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'completed' | 'expired' | 'cancelled'>('pending');
  const [error, setError] = useState<string | null>(null);
  const [orderBump, setOrderBump] = useState(false);
  const [hasSpecialDiscount, setHasSpecialDiscount] = useState(false);
  const [discountType, setDiscountType] = useState<'regular' | 'bump50'>('regular');
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [purchaseEventFired, setPurchaseEventFired] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const specialPriceStr = sessionStorage.getItem('pixSpecialPrice');
  const isSpecialDiscount = sessionStorage.getItem('pixSpecialDiscount') === 'true';
  const pixDiscountType = sessionStorage.getItem('pixDiscountType') as 'regular' | 'bump50' | null;
  
  const basePrice = isSpecialDiscount && specialPriceStr ? parseFloat(specialPriceStr) : 39.98;
  const orderBumpTotal = (orderBump && pixDiscountType !== 'bump50') ? ORDER_BUMP_INFO.price : 0;
  const totalPrice = basePrice + orderBumpTotal;

  useEffect(() => {
    const orderBumpStr = sessionStorage.getItem('checkoutOrderBump');
    if (orderBumpStr) {
      setOrderBump(JSON.parse(orderBumpStr));
    }
    setHasSpecialDiscount(isSpecialDiscount);
    if (pixDiscountType) {
      setDiscountType(pixDiscountType);
    }
    
    // Utmify Pixel
    (window as any).pixelId = "69406f35ad5cf417951e1f5f";
    const utmifyScript = document.createElement("script");
    utmifyScript.setAttribute("async", "");
    utmifyScript.setAttribute("defer", "");
    utmifyScript.setAttribute("src", "https://cdn.utmify.com.br/scripts/pixel/pixel.js");
    document.head.appendChild(utmifyScript);
    
    return () => {
      if (utmifyScript.parentNode) {
        utmifyScript.parentNode.removeChild(utmifyScript);
      }
    };
  }, []);

  const generatePix = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const orderBumpStr = sessionStorage.getItem('checkoutOrderBump');
      const orderBump = orderBumpStr ? JSON.parse(orderBumpStr) : false;
      const specialPrice = sessionStorage.getItem('pixSpecialPrice');
      const hasDiscount = sessionStorage.getItem('pixSpecialDiscount') === 'true';
      const discountTypeStr = sessionStorage.getItem('pixDiscountType');
      const isBump50 = discountTypeStr === 'bump50';
      
      const addressStr = sessionStorage.getItem('checkoutAddress');
      const addressData = addressStr ? JSON.parse(addressStr) : {};
      const customerName = addressData.nome || '';
      const customerPhone = addressData.telefone || '';
      
      const res = await apiRequest('POST', '/api/pix/create', { 
        orderBump: isBump50 ? false : orderBump,
        specialPrice: hasDiscount ? parseFloat(specialPrice || '29.87') : undefined,
        customerName: customerName,
        customerPhone: customerPhone,
        customerEmail: addressData.email || 'cliente@email.com',
        address: {
          cep: addressData.cep || '',
          cidade: addressData.cidade || '',
          estado: addressData.estado || '',
          numero: addressData.numero || '',
          rua: addressData.rua || '',
          complemento: addressData.complemento || '',
          bairro: addressData.bairro || '',
        },
      });
      const response = await res.json();

      if (response.success) {
        setPixData({
          paymentId: response.paymentId,
          pixCode: response.pixCode,
          qrCodeBase64: response.qrCodeBase64,
          qrCodeUrl: response.qrCodeUrl,
          amount: response.amount,
        });
        setTimeLeft(300);
        setPaymentStatus('pending');
      } else {
        setError(response.error || "Erro ao gerar PIX. Tente novamente.");
        toast({
          title: "Erro ao gerar PIX",
          description: response.error || "Tente novamente em alguns instantes.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      console.error('Error creating PIX:', err);
      setError(err.message || "Erro ao gerar PIX. Tente novamente.");
      toast({
        title: "Erro ao gerar PIX",
        description: err.message || "Tente novamente em alguns instantes.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    generatePix();
  }, []);

  useEffect(() => {
    if (pixData && timeLeft > 0 && paymentStatus === 'pending') {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setPaymentStatus('expired');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [pixData, timeLeft, paymentStatus]);

  const confirmPayment = (paidAmount: number) => {
    console.log('=== PAYMENT CONFIRMED BY SYNC PAY ===');
    console.log('PIX Amount Paid:', paidAmount);
    sessionStorage.setItem('mainPurchaseConfirmed', 'true');
    sessionStorage.setItem('purchaseAmount', paidAmount.toString());
    
    if (!purchaseEventFired) {
      console.log('=== FIRING META PIXEL PURCHASE EVENT ON PAYMENT CONFIRMED ===');
      trackPurchase(paidAmount);
      setPurchaseEventFired(true);
      console.log('Meta Pixel Purchase event fired with value:', paidAmount);
    }
  };

  useEffect(() => {
    if (pixData && paymentStatus === 'pending') {
      pollingRef.current = setInterval(async () => {
        try {
          const response = await fetch(`/api/pix/status/${pixData.paymentId}`);
          const data = await response.json();
          
          if (data.success && data.status === 'completed') {
            setPaymentStatus('completed');
            if (pollingRef.current) {
              clearInterval(pollingRef.current);
            }
            const paidAmount = data.amount ? data.amount / 100 : totalPrice;
            confirmPayment(paidAmount);
            toast({
              title: "Pagamento confirmado!",
              description: "Seu pedido foi processado com sucesso.",
            });
            setTimeout(() => {
              navigate('/obrigado');
            }, 2000);
          } else if (data.status === 'expired' || data.status === 'cancelled') {
            setPaymentStatus(data.status);
            if (pollingRef.current) {
              clearInterval(pollingRef.current);
            }
          }
        } catch (error) {
          console.error('Error checking payment status:', error);
        }
      }, 5000);

      return () => {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
        }
      };
    }
  }, [pixData, paymentStatus, navigate, toast]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const copyPixCode = () => {
    if (pixData?.pixCode) {
      navigator.clipboard.writeText(pixData.pixCode);
      setPixCopied(true);
      
      toast({
        title: "Código PIX copiado!",
        description: "Cole no app do seu banco para pagar.",
      });
      setTimeout(() => setPixCopied(false), 3000);
    }
  };

  const handleCheckPayment = async () => {
    if (!pixData) return;
    
    setIsCheckingPayment(true);
    try {
      const response = await fetch(`/api/pix/status/${pixData.paymentId}`);
      const data = await response.json();
      
      console.log('=== PIX STATUS CHECK ===');
      console.log('Response:', data);
      console.log('Status:', data.status);
      
      if (data.success && data.status === 'completed') {
        setPaymentStatus('completed');
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
        }
        const paidAmount = data.amount ? data.amount / 100 : totalPrice;
        confirmPayment(paidAmount);
        toast({
          title: "Pagamento confirmado!",
          description: "Seu pedido foi processado com sucesso.",
        });
        setTimeout(() => {
          navigate('/obrigado');
        }, 2000);
      } else if (data.status === 'expired' || data.status === 'cancelled') {
        setPaymentStatus(data.status);
        toast({
          title: "Pagamento não encontrado",
          description: data.status === 'expired' ? "O PIX expirou. Gere um novo código." : "O pagamento foi cancelado.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Aguardando pagamento",
          description: "Ainda não identificamos seu pagamento. Tente novamente em alguns instantes.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      toast({
        title: "Erro ao verificar",
        description: "Não foi possível verificar o pagamento. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsCheckingPayment(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden relative">
      <div 
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(135deg, #0a0a0a 0%, #0d1f17 30%, #0a0a0a 50%, #0f1f18 70%, #0a0a0a 100%)',
          backgroundSize: '300% 300%',
          animation: 'gradientShift 20s ease infinite',
        }}
      />
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-900/15 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-900/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '3s' }} />
      </div>
      <div className="relative z-10 w-full max-w-lg mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/checkout")}
            className="mb-4"
            data-testid="button-back"
            disabled={paymentStatus === 'completed'}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-2">
              Pague com <span className="text-green-400">PIX</span>
            </h1>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="mb-4 border-green-500/30 bg-green-500/5">
            <CardContent className="pt-4 space-y-3">
              {hasSpecialDiscount && (
                <div className="bg-gradient-to-r from-orange-500/20 to-green-500/20 rounded-lg p-3 mb-3 border border-orange-500/30">
                  <p className="text-center text-sm font-bold text-orange-400">
                    {discountType === 'bump50' 
                      ? '50% OFF Aplicado! Impressora + Kit Completo' 
                      : 'Desconto Especial Aplicado! Economia de R$10,00'}
                  </p>
                </div>
              )}
              
              <p className="text-sm font-semibold text-green-400 mb-2">Resumo do Pedido</p>
              
              {discountType === 'bump50' ? (
                <>
                  <div className="flex gap-3 items-center">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      <img 
                        src={productImage} 
                        alt="Impressora Térmica" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">Impressora + Kit Completo</p>
                      <p className="text-xs text-muted-foreground">Combo com 50% OFF</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground line-through">R$68,98</p>
                      <p className="font-bold text-green-400">R${basePrice.toFixed(2).replace('.', ',')}</p>
                    </div>
                  </div>

                  <div className="border-t border-green-500/30 pt-3 flex justify-between items-center">
                    <p className="font-bold">Total <span className="text-xs text-green-400">(50% OFF!)</span></p>
                    <div className="text-right">
                      <p className="text-xl font-bold text-green-400">R${totalPrice.toFixed(2).replace('.', ',')}</p>
                      <p className="text-xs text-muted-foreground line-through">R$68,98</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex gap-3 items-center">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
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
                      {hasSpecialDiscount ? (
                        <>
                          <p className="text-xs text-muted-foreground line-through">R$39,98</p>
                          <p className="font-bold text-green-400">R${basePrice.toFixed(2).replace('.', ',')}</p>
                        </>
                      ) : (
                        <p className="font-bold text-green-400">R$39,98</p>
                      )}
                    </div>
                  </div>

                  {orderBump && (
                    <div className="flex gap-3 items-center border-t border-green-500/20 pt-3">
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

                  <div className="border-t border-green-500/30 pt-3 flex justify-between items-center">
                    <p className="font-bold">Total <span className="text-xs text-green-400">{hasSpecialDiscount ? '(Desconto Especial!)' : '(55% OFF)'}</span></p>
                    <div className="text-right">
                      <p className="text-xl font-bold text-green-400">R${totalPrice.toFixed(2).replace('.', ',')}</p>
                      <p className="text-xs text-muted-foreground line-through">R$159,99</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-green-500/30 bg-green-500/5">
            <CardContent className="pt-6 space-y-4">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Loader2 className="w-10 h-10 animate-spin text-green-400 mb-4" />
                  <p className="text-muted-foreground">Gerando código PIX...</p>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <p className="text-red-400 mb-4 text-center">{error}</p>
                  <Button
                    onClick={generatePix}
                    className="bg-green-600 hover:bg-green-700 text-white"
                    data-testid="button-retry-pix"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Tentar novamente
                  </Button>
                </div>
              ) : pixData ? (
                <>
                  {paymentStatus === 'completed' ? (
                    <div className="flex items-center justify-center gap-2 text-green-400 bg-green-500/10 rounded-lg py-3">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-bold">Pagamento confirmado!</span>
                    </div>
                  ) : paymentStatus === 'expired' ? (
                    <div className="flex items-center justify-center gap-2 text-red-400 bg-red-500/10 rounded-lg py-3">
                      <Clock className="w-5 h-5" />
                      <span className="font-bold">PIX expirado</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-amber-400 bg-amber-500/10 rounded-lg py-2">
                      <Clock className="w-4 h-4" />
                      <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
                      <span className="text-sm">para pagar</span>
                    </div>
                  )}

                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-400">
                      R$ {(pixData.amount / 100).toFixed(2).replace('.', ',')}
                    </p>
                    <p className="text-xs text-muted-foreground">Valor com desconto PIX</p>
                  </div>

                  {paymentStatus === 'pending' && (
                    <>
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground text-center font-medium">
                          Copie o código PIX abaixo:
                        </p>
                        <div className="relative">
                          <Input 
                            value={pixData.pixCode}
                            readOnly
                            className="pr-12 font-mono text-xs h-auto py-3 break-all"
                            data-testid="input-pix-code"
                          />
                        </div>
                      </div>

                      <Button
                        className="w-full bg-green-600 hover:bg-green-700 text-white"
                        onClick={copyPixCode}
                        data-testid="button-copy-pix-main"
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copiar código PIX
                      </Button>

                      <div className="text-center text-xs text-muted-foreground space-y-1">
                        <p>1. Abra o app do seu banco</p>
                        <p>2. Escolha pagar com PIX Copia e Cola</p>
                        <p>3. Cole o código e confirme o pagamento</p>
                      </div>

                      <Button
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                        onClick={handleCheckPayment}
                        disabled={isCheckingPayment}
                        data-testid="button-check-payment"
                      >
                        {isCheckingPayment ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Verificando...
                          </>
                        ) : (
                          <>
                            <Check className="w-4 h-4 mr-2" />
                            Já Paguei
                          </>
                        )}
                      </Button>

                      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Aguardando confirmação do pagamento...</span>
                      </div>
                    </>
                  )}

                  {paymentStatus === 'expired' && (
                    <Button
                      className="w-full bg-green-600 hover:bg-green-700 text-white"
                      onClick={generatePix}
                      data-testid="button-generate-new-pix"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Gerar novo código PIX
                    </Button>
                  )}

                  <div className="flex items-center justify-center gap-2 pt-4 border-t border-border">
                    <ShieldCheck className="w-4 h-4 text-green-400" />
                    <span className="text-xs text-muted-foreground">Pagamento seguro 100% e criptografado.</span>
                  </div>

                  <div className="flex justify-center pt-2">
                    <img 
                      src={pixLogo} 
                      alt="PIX - Powered by Banco Central" 
                      className="h-12 object-contain"
                    />
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
