import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  CheckCircle2,
  Package,
  Truck,
  Mail,
  ArrowRight,
  Sparkles,
  Heart,
  Gift
} from "lucide-react";
import { useLocation } from "wouter";

import productImage from "@assets/lancheira_1764031985613.png";
import garrafaImage from "@assets/fotodagarrafa_1764184916413.png";
import ebookImage from "@assets/fotodoebook_1764184916411.png";

interface OrderItem {
  id: string;
  title: string;
  price: number;
  image?: string;
  type: 'main' | 'orderbump' | 'upsell' | 'downsell';
}

export default function ThankYouPage() {
  const [, navigate] = useLocation();
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [totalValue, setTotalValue] = useState(0);

  useEffect(() => {
    const items: OrderItem[] = [];
    
    const paymentMethod = sessionStorage.getItem('checkoutPaymentMethod');
    const mainPrice = paymentMethod === 'pix' ? 39.87 : 48.24;
    
    items.push({
      id: 'xiaomi-lancheira',
      title: 'XIAOMI - Marmita Elétrica Aquecida',
      price: mainPrice,
      image: productImage,
      type: 'main',
    });

    const orderBumpsStr = sessionStorage.getItem('checkoutOrderBumps');
    if (orderBumpsStr) {
      const orderBumps = JSON.parse(orderBumpsStr);
      if (orderBumps.miniPotes) {
        items.push({
          id: 'mini-potes',
          title: 'Kit 3 Mini Potes Herméticos',
          price: 10.97,
          type: 'orderbump',
        });
      }
      if (orderBumps.segundaLancheira) {
        items.push({
          id: 'segunda-lancheira',
          title: '2ª Lancheira Elétrica XIAOMI',
          price: 29.97,
          image: productImage,
          type: 'orderbump',
        });
      }
    }

    const upsellAccepted = sessionStorage.getItem('upsellAccepted');
    const upsellPaid = sessionStorage.getItem('upsellPaid');
    if (upsellAccepted === 'true' && upsellPaid === 'true') {
      items.push({
        id: 'garrafa-termica',
        title: 'Garrafa Térmica Inteligente',
        price: 25.56,
        image: garrafaImage,
        type: 'upsell',
      });
    }

    const downsellAccepted = sessionStorage.getItem('downsellAccepted');
    const downsellPaid = sessionStorage.getItem('downsellPaid');
    if (downsellAccepted === 'true' && downsellPaid === 'true') {
      items.push({
        id: 'ebook-receitas',
        title: 'E-book 365 Receitas Fit',
        price: 19.78,
        image: ebookImage,
        type: 'downsell',
      });
    }

    setOrderItems(items);
    setTotalValue(items.reduce((acc, item) => acc + item.price, 0));
  }, []);

  const getTypeLabel = (type: string) => {
    switch(type) {
      case 'main': return 'Produto Principal';
      case 'orderbump': return 'Adicional';
      case 'upsell': return 'Oferta Especial';
      case 'downsell': return 'Oferta Especial';
      default: return '';
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch(type) {
      case 'main': return 'bg-green-500/20 text-green-400';
      case 'orderbump': return 'bg-orange-500/20 text-orange-400';
      case 'upsell': return 'bg-purple-500/20 text-purple-400';
      case 'downsell': return 'bg-pink-500/20 text-pink-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/3 right-0 w-[400px] h-[400px] bg-pink-500/15 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-green-500/10 rounded-full blur-3xl" />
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
              <span className="gradient-text">Parabéns!</span> Seu pedido foi confirmado!
            </h1>
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
              <p>Estamos separando seus produtos...</p>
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
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Gift className="w-5 h-5 text-purple-400" />
                Resumo do Pedido
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {orderItems.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="flex items-center gap-4 p-3 rounded-lg bg-card/50 border border-border"
                >
                  {item.image ? (
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center overflow-hidden flex-shrink-0">
                      <img 
                        src={item.image} 
                        alt={item.title} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-orange-500/20 to-pink-500/20 flex items-center justify-center flex-shrink-0">
                      <Package className="w-8 h-8 text-orange-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium mb-1 ${getTypeBadgeColor(item.type)}`}>
                      {getTypeLabel(item.type)}
                    </span>
                    <p className="font-medium text-sm truncate">{item.title}</p>
                  </div>
                  <p className="font-bold text-green-400 flex-shrink-0">
                    R${item.price.toFixed(2).replace('.', ',')}
                  </p>
                </motion.div>
              ))}

              <div className="border-t border-border pt-4 mt-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold">Total do Pedido</span>
                  <span className="text-2xl font-bold gradient-text">
                    R${totalValue.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="space-y-4"
        >
          <Card className="overflow-hidden">
            <CardContent className="py-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Mail className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base mb-1">
                    Fique de olho no seu e-mail!
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    A <span className="text-pink-400 font-semibold">Emilly</span> irá enviar o <span className="text-purple-400 font-semibold">código de rastreio</span> assim que seu pedido for despachado.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center border border-blue-500/30 flex-shrink-0">
                  <Truck className="w-6 h-6 text-blue-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-base">Entrega Expressa</h3>
                  <p className="text-sm text-muted-foreground">
                    Seu produto será entregue em até <span className="text-green-400 font-bold">7 dias úteis</span>
                  </p>
                </div>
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
            onClick={() => {
              sessionStorage.clear();
              navigate("/");
            }}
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
