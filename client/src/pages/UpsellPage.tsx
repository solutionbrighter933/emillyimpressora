import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2,
  Truck,
  Copy,
  Check,
  Bot,
  Ruler,
  VolumeX,
  BatteryCharging,
  Sparkles,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { trackUpsellPurchase } from "@/lib/metaPixel";

import roboImage1 from "@assets/roboquelimpa_1764197663142.png";
import roboImage2 from "@assets/roboquelimpafoto2_1764197663142.png";
import roboImage3 from "@assets/roboquelimpafoto3_1764197663142.png";
import roboImage4 from "@assets/roboquelimpafoto4_1764197663141.png";

const UPSELL_PRODUCT = {
  id: 'robo-aspirador',
  title: 'Robô Aspirador Sweeping Robot',
  price: 39.99,
  originalPrice: 129.88,
};

const productImages = [roboImage1, roboImage2, roboImage3, roboImage4];

interface PixPaymentData {
  paymentId: string;
  pixCode: string;
  amount: number;
  expiresAt: string;
}

export default function UpsellPage() {
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showPix, setShowPix] = useState(false);
  const [pixData, setPixData] = useState<PixPaymentData | null>(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'completed'>('pending');
  const [timeLeft, setTimeLeft] = useState(600);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const mainPurchase = sessionStorage.getItem('mainPurchaseConfirmed');
    if (!mainPurchase) {
      navigate('/');
    }
  }, [navigate]);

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
            
            trackUpsellPurchase(UPSELL_PRODUCT.price, UPSELL_PRODUCT.id, UPSELL_PRODUCT.title);
            
            toast({
              title: "Pagamento confirmado!",
              description: "Robô Aspirador adicionado ao seu pedido.",
            });
            sessionStorage.setItem('upsellPaid', 'true');
            sessionStorage.setItem('upsellAccepted', 'true');
            sessionStorage.setItem('upsellProduct', JSON.stringify(UPSELL_PRODUCT));
            setTimeout(() => navigate('/obrigado'), 2000);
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

  useEffect(() => {
    if (showPix && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [showPix, timeLeft]);

  const handleAcceptUpsell = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest('POST', '/api/pix/create-upsell', {
        product: UPSELL_PRODUCT.id,
      });
      const response = await res.json();

      if (response.success) {
        setPixData({
          paymentId: response.paymentId,
          pixCode: response.pixCode,
          amount: response.amount,
          expiresAt: response.expiresAt,
        });
        setShowPix(true);
        setTimeLeft(600);
      } else {
        toast({
          title: "Erro ao gerar PIX",
          description: response.error || "Tente novamente.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error('Error creating upsell PIX:', error);
      toast({
        title: "Erro",
        description: "Não foi possível processar. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeclineUpsell = () => {
    sessionStorage.setItem('upsellAccepted', 'false');
    navigate('/obrigado');
  };

  const handleCopyPix = () => {
    if (pixData?.pixCode) {
      navigator.clipboard.writeText(pixData.pixCode);
      setPixCopied(true);
      toast({
        title: "Código copiado!",
        description: "Cole no seu app de pagamentos.",
      });
      setTimeout(() => setPixCopied(false), 3000);
    }
  };

  const [isVerifying, setIsVerifying] = useState(false);

  const handlePixPaid = async () => {
    if (!pixData) return;
    
    setIsVerifying(true);
    try {
      const response = await fetch(`/api/pix/status/${pixData.paymentId}`);
      const data = await response.json();
      
      if (data.success && data.status === 'completed') {
        trackUpsellPurchase(UPSELL_PRODUCT.price, UPSELL_PRODUCT.id, UPSELL_PRODUCT.title);
        
        sessionStorage.setItem('upsellPaid', 'true');
        sessionStorage.setItem('upsellAccepted', 'true');
        sessionStorage.setItem('upsellProduct', JSON.stringify(UPSELL_PRODUCT));
        
        toast({
          title: "Pagamento confirmado!",
          description: "Robô Aspirador adicionado ao seu pedido.",
        });
        
        navigate('/obrigado');
      } else {
        toast({
          title: "Pagamento ainda não confirmado",
          description: "Aguarde alguns instantes e tente novamente.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      toast({
        title: "Erro ao verificar pagamento",
        description: "Tente novamente em alguns segundos.",
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % productImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + productImages.length) % productImages.length);
  };

  if (showPix && pixData) {
    return (
      <div className="min-h-screen bg-background overflow-x-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-lg mx-auto px-4 py-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center mb-6"
          >
            <h1 className="text-2xl font-bold mb-2">
              Pague o PIX para garantir seu <span className="gradient-text">Robô Aspirador</span>
            </h1>
            <p className="text-3xl font-bold text-green-400">
              R${UPSELL_PRODUCT.price.toFixed(2).replace('.', ',')}
            </p>
          </motion.div>

          <Card className="mb-4">
            <CardContent className="pt-6 space-y-4">
              <div className="bg-muted rounded-lg p-4">
                <p className="text-xs text-muted-foreground mb-2 text-center">
                  Código PIX Copia e Cola:
                </p>
                <div className="bg-background rounded p-3 text-xs font-mono break-all max-h-24 overflow-y-auto">
                  {pixData.pixCode}
                </div>
              </div>
              
              <Button
                onClick={handleCopyPix}
                className="w-full"
                variant="outline"
                data-testid="button-copy-upsell-pix"
              >
                {pixCopied ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar Código PIX
                  </>
                )}
              </Button>

              <Button
                onClick={handlePixPaid}
                className="w-full gradient-bg glow-effect text-white font-bold"
                data-testid="button-confirm-upsell"
                disabled={isVerifying}
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Verificando pagamento...
                  </>
                ) : (
                  'Já paguei o PIX'
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                Após o pagamento, clique em "Já paguei" para verificar.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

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
          <div className="bg-red-600 text-white py-4 px-4 rounded-lg text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <AlertTriangle className="w-6 h-6" />
              <p className="text-xl font-bold">
                ESPERE!
              </p>
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-lg font-semibold">
              Você esqueceu de quem vai cuidar do chão...
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <Card className="overflow-hidden border-2 border-purple-500/30">
            <div className="relative">
              <div className="aspect-square max-h-80 bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex items-center justify-center overflow-hidden">
                <motion.img 
                  key={currentImageIndex}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  src={productImages[currentImageIndex]} 
                  alt="Robô Aspirador Sweeping Robot" 
                  className="w-full h-full object-contain p-4"
                />
              </div>
              
              <button 
                onClick={prevImage}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 flex items-center justify-center border border-border hover:bg-background transition-colors"
                data-testid="button-prev-image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button 
                onClick={nextImage}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 flex items-center justify-center border border-border hover:bg-background transition-colors"
                data-testid="button-next-image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {productImages.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      idx === currentImageIndex ? 'bg-purple-500' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>

              <div className="absolute top-4 right-4">
                <Badge className="bg-red-500 text-white text-sm font-bold px-3 py-1">
                  65% OFF
                </Badge>
              </div>
            </div>
            
            <CardContent className="pt-6 space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">
                  <span className="gradient-text">Robô Aspirador</span>
                </h2>
                <p className="text-lg text-muted-foreground">Sweeping Robot</p>
              </div>

              <div className="space-y-4 text-sm">
                <p className="text-muted-foreground leading-relaxed">
                  Você acabou de garantir o <strong className="text-foreground">Mini Mop</strong> para limpar vidros, mesas e pias com facilidade. <span className="text-green-400 font-semibold">Parabéns pela escolha inteligente!</span>
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Mas sejamos sinceros: <strong className="text-foreground">de que adianta a pia estar brilhando se o chão da sala está cheio de pelos, poeira e cabelos?</strong>
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Você não precisa varrer a casa inteira antes de usar seu Mini Mop. <span className="text-purple-400 font-semibold">Deixe a tecnologia fazer o trabalho sujo e repetitivo por você.</span>
                </p>
              </div>

              <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Inteligência Autônoma</p>
                    <p className="text-xs text-muted-foreground">Ele desvia de obstáculos e limpa cantos difíceis sozinho.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <Ruler className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Design Ultra-Slim</p>
                    <p className="text-xs text-muted-foreground">Com apenas 6cm de altura, ele entra onde sua vassoura não chega (embaixo do sofá, da cama e do rack).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                    <VolumeX className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Silencioso e Discreto</p>
                    <p className="text-xs text-muted-foreground">Limpa sem parecer que tem uma turbina ligada na sala.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                    <BatteryCharging className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Bateria Recarregável USB</p>
                    <p className="text-xs text-muted-foreground">Nada de pilhas. Carregou, ligou, limpou.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-pink-500/20 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-4 h-4 text-pink-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Função Pano Mágico</p>
                    <p className="text-xs text-muted-foreground">Além de aspirar, ele arrasta um pano de microfibra para capturar o pó fino que a vassoura espalha.</p>
                  </div>
                </div>
              </div>

              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
                <p className="text-sm text-red-400 font-semibold">
                  Essa oferta não estará disponível no site. Se você fechar esta janela, perderá o desconto de 65% para sempre.
                </p>
              </div>

              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                <div className="flex items-center gap-2 text-green-400">
                  <Truck className="w-4 h-4 flex-shrink-0" />
                  <p className="text-sm font-medium">
                    Como já estamos separando seu pedido, não vamos te cobrar o frete dessa unidade!
                  </p>
                </div>
              </div>

              <div className="text-center py-3">
                <p className="text-sm text-muted-foreground line-through">
                  De R${UPSELL_PRODUCT.originalPrice.toFixed(2).replace('.', ',')}
                </p>
                <p className="text-4xl font-bold gradient-text">
                  Por apenas R${UPSELL_PRODUCT.price.toFixed(2).replace('.', ',')}
                </p>
                <Badge className="mt-2 bg-green-500/20 text-green-400 border-green-500/50">
                  Economia de R${(UPSELL_PRODUCT.originalPrice - UPSELL_PRODUCT.price).toFixed(2).replace('.', ',')}
                </Badge>
              </div>

              <Button
                onClick={handleAcceptUpsell}
                size="lg"
                className="w-full gradient-bg glow-effect text-white font-bold py-7 text-base hover:scale-[1.02] transition-transform"
                disabled={isLoading}
                data-testid="button-accept-upsell"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Gerando PIX...
                  </>
                ) : (
                  <>
                    SIM! QUERO ADICIONAR POR R${UPSELL_PRODUCT.price.toFixed(2).replace('.', ',')}
                  </>
                )}
              </Button>
              
              <p className="text-xs text-center text-muted-foreground">
                Ao clicar, um novo código PIX promocional será gerado. Pague para garantir este item extra no mesmo frete.
              </p>

              <button
                onClick={handleDeclineUpsell}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground underline py-2 transition-colors"
                data-testid="button-decline-upsell"
              >
                Não, obrigado. Prefiro continuar varrendo o chão todos os dias.
              </button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
