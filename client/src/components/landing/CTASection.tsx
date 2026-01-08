import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Truck, Shield, CreditCard, Flame, Gift } from "lucide-react";
import { useState, useEffect } from "react";
import { SiInstagram } from "react-icons/si";
import { useLocation } from "wouter";

const instagramBuyers = [
  "@amandamelo474",
  "@leonardi.sandra",
  "@jessi_oliveira",
  "@patriciabarcellos40",
  "@adrianacristina26",
  "@leticia_a_carvalho65",
  "@ionetef577",
  "@zizi_oliveira52",
  "@jardeldogesso1",
  "@fabicristina10",
  "@susuziita",
];

export default function CTASection() {
  const [, navigate] = useLocation();
  const [unitsLeft, setUnitsLeft] = useState(11);
  const [notification, setNotification] = useState<string | null>(null);
  const [showReservedMessage, setShowReservedMessage] = useState(false);
  const [buyerIndex, setBuyerIndex] = useState(0);

  const handleBuyClick = () => {
    navigate("/checkout");
  };

  useEffect(() => {
    if (unitsLeft <= 1) {
      setShowReservedMessage(true);
      return;
    }

    const interval = setInterval(() => {
      if (unitsLeft > 1) {
        const buyer = instagramBuyers[buyerIndex % instagramBuyers.length];
        setNotification(buyer);
        setBuyerIndex((prev) => prev + 1);
        
        setTimeout(() => {
          setUnitsLeft((prev) => Math.max(1, prev - 1));
        }, 1500);

        setTimeout(() => {
          setNotification(null);
        }, 4000);
      }
    }, 16000);

    return () => clearInterval(interval);
  }, [unitsLeft, buyerIndex]);

  return (
    <section
      id="cta"
      className="relative py-24 px-4 overflow-hidden"
      data-testid="cta-section"
    >
      <div className="absolute inset-0 bg-gradient-to-t from-card/50 to-background" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] gradient-bg rounded-full blur-3xl opacity-10" />
      
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, x: 100, y: 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="fixed bottom-6 right-4 z-50 bg-card border border-border rounded-lg p-4 shadow-xl max-w-xs"
            data-testid="notification-purchase"
          >
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 flex items-center justify-center">
                <SiInstagram className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{notification}</p>
                <p className="text-xs text-green-400">acabou de comprar!</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-4xl mx-auto relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex flex-wrap justify-center gap-3 mb-6">
            <Badge className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-500 text-white border-0">
              <span>Últimas Unidades</span>
            </Badge>
            <Badge className="px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white border-0">
              <Flame className="w-4 h-4 mr-1" />
              <span className="font-bold">55% OFF no PIX</span>
            </Badge>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6">
            É <span className="gradient-text">Agora</span> ou Nunca!
          </h2>

          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            A impressora portátil que te dá liberdade para imprimir onde você quiser, sem tinta e sem fios
          </p>

          <div className="flex flex-col items-center gap-4 mb-10">
            <div className="flex items-baseline gap-2">
              <span className="text-muted-foreground line-through text-xl">R$159,99</span>
              <span className="text-5xl font-bold gradient-text">R$39,98</span>
            </div>
            
            <motion.div
              key={unitsLeft}
              initial={{ scale: 1.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 border border-red-500/50"
              data-testid="units-counter"
            >
              <Flame className="w-4 h-4 text-red-400 animate-pulse" />
              <span className="text-red-400 font-bold">
                {showReservedMessage ? (
                  "Última unidade!"
                ) : (
                  `Restam apenas ${unitsLeft} unidades!`
                )}
              </span>
            </motion.div>

            <AnimatePresence>
              {showReservedMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-orange-500/20 border border-purple-500/50"
                  data-testid="reserved-message"
                >
                  <Gift className="w-5 h-5 text-purple-400" />
                  <span className="text-sm sm:text-base font-semibold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
                    Reservamos essa para você, enquanto permanecer no site!
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12"
          >
            <Button
              size="lg"
              className="gradient-bg glow-effect text-white font-bold px-12 py-7 text-xl hover:scale-105 transition-transform"
              onClick={handleBuyClick}
              data-testid="button-cta-buy"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Comprar Agora
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground"
          >
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-green-400" />
              <span>Frete Grátis</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-400" />
              <span>Garantia de 1 Ano</span>
            </div>
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-400" />
              <span>Pagamento Seguro</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
