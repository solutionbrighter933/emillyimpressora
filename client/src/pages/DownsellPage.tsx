import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Loader2,
  BookOpen,
  ChefHat,
  Salad,
  Copy,
  Check,
  Clock
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import ebookImage from "@assets/fotodoebook_1764184916411.png";

const DOWNSELL_PRODUCT = {
  id: 'ebook-receitas',
  title: 'E-book 365 Receitas Fit & Práticas',
  price: 19.78,
  originalPrice: 37.87,
};

interface PixPaymentData {
  paymentId: string;
  pixCode: string;
  amount: number;
  expiresAt: string;
}

export default function DownsellPage() {
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showPix, setShowPix] = useState(false);
  const [pixData, setPixData] = useState<PixPaymentData | null>(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'completed'>('pending');
  const [timeLeft, setTimeLeft] = useState(600);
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
            toast({
              title: "Pagamento confirmado!",
              description: "E-book adicionado ao seu pedido.",
            });
            sessionStorage.setItem('downsellPaid', 'true');
            sessionStorage.setItem('downsellAccepted', 'true');
            sessionStorage.setItem('downsellProduct', JSON.stringify(DOWNSELL_PRODUCT));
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

  const handleAcceptDownsell = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest('POST', '/api/pix/create-upsell', {
        product: DOWNSELL_PRODUCT.id,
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
      console.error('Error creating downsell PIX:', error);
      toast({
        title: "Erro",
        description: "Não foi possível processar. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeclineDownsell = () => {
    sessionStorage.setItem('downsellAccepted', 'false');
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

  const handlePixPaid = () => {
    sessionStorage.setItem('downsellPaid', 'true');
    navigate('/obrigado');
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
              Pague o PIX para garantir seu <span className="gradient-text">E-book</span>
            </h1>
            <p className="text-3xl font-bold text-green-400">
              R${DOWNSELL_PRODUCT.price.toFixed(2).replace('.', ',')}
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
                data-testid="button-copy-downsell-pix"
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
                data-testid="button-confirm-downsell"
              >
                Já paguei o PIX
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                Após o pagamento, você receberá o e-book por e-mail em até 5 minutos.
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
          <div className="text-center mb-6">
            <h1 className="text-xl sm:text-2xl font-bold mb-2">
              Tudo bem! Entendi que você não precisa da garrafa agora...
            </h1>
            <p className="text-muted-foreground">
              Mas não quero que você sofra sem saber o que cozinhar para levar na sua nova lancheira.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="aspect-[3/4] max-h-96 bg-gradient-to-br from-green-500/20 to-yellow-500/20 flex items-center justify-center overflow-hidden">
                <img 
                  src={ebookImage} 
                  alt="E-book 365 Receitas Fit" 
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="absolute top-4 right-4">
                <div className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  DIGITAL - ENTREGA IMEDIATA
                </div>
              </div>
            </div>
            
            <CardContent className="pt-6 space-y-4">
              <h2 className="text-xl font-bold text-center">
                <span className="gradient-text">E-book Exclusivo:</span> 365 Receitas Fit & Práticas
              </h2>

              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  O maior problema de quem leva marmita é a <strong className="text-foreground">falta de criatividade</strong>. Acaba comendo sempre a mesma coisa: frango grelhado e batata doce.
                </p>
                <p>
                  São <strong className="text-foreground">365 receitas</strong> pensadas para serem aquecidas na lancheira elétrica (não ressecam e ficam suculentas).
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 py-4">
                <div className="flex flex-col items-center text-center p-3 rounded-lg bg-green-500/10">
                  <BookOpen className="w-6 h-6 text-green-400 mb-2" />
                  <p className="text-xs font-medium">365 Receitas</p>
                </div>
                <div className="flex flex-col items-center text-center p-3 rounded-lg bg-orange-500/10">
                  <ChefHat className="w-6 h-6 text-orange-400 mb-2" />
                  <p className="text-xs font-medium">Fáceis de Fazer</p>
                </div>
                <div className="flex flex-col items-center text-center p-3 rounded-lg bg-purple-500/10">
                  <Salad className="w-6 h-6 text-purple-400 mb-2" />
                  <p className="text-xs font-medium">Saudáveis</p>
                </div>
              </div>

              <div className="text-center py-2">
                <p className="text-sm text-muted-foreground line-through">
                  De R${DOWNSELL_PRODUCT.originalPrice.toFixed(2).replace('.', ',')}
                </p>
                <p className="text-3xl font-bold gradient-text">
                  Por apenas R${DOWNSELL_PRODUCT.price.toFixed(2).replace('.', ',')}
                </p>
              </div>

              <Button
                onClick={handleAcceptDownsell}
                size="lg"
                className="w-full gradient-bg glow-effect text-white font-bold py-6 text-base hover:scale-[1.02] transition-transform"
                disabled={isLoading}
                data-testid="button-accept-downsell"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Gerando PIX...
                  </>
                ) : (
                  <>
                    ADICIONAR E-BOOK AO PEDIDO POR APENAS R${DOWNSELL_PRODUCT.price.toFixed(2).replace('.', ',')}
                  </>
                )}
              </Button>
              
              <p className="text-xs text-center text-muted-foreground">
                Ao clicar, um novo código PIX promocional será gerado. Pague para garantir este item extra.
              </p>

              <button
                onClick={handleDeclineDownsell}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground underline py-2 transition-colors"
                data-testid="button-decline-downsell"
              >
                Não, eu já tenho receitas suficientes.
              </button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
