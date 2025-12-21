import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useLocation } from "wouter";

import productImage1 from "@assets/impressora6_1764205491632.png";
import productImage2 from "@assets/impressora1_1764205491639.png";
import productImage3 from "@assets/impressora2_1764205491636.png";
import productImage4 from "@assets/impressora3_1764205491637.png";
import productImage5 from "@assets/impressora4_1764205491639.png";
import productImage6 from "@assets/impressora5_1764205491638.png";
import usaFlagImage from "@assets/kimklmk_1764047191187.webp";

const productImages = [
  { src: productImage1, alt: "Impressora Portátil - Formatos A4, A5 e US Letter" },
  { src: productImage2, alt: "Impressora Portátil - Compacta e Leve" },
  { src: productImage3, alt: "Impressora Portátil - Conexão Bluetooth" },
  { src: productImage4, alt: "Impressora Portátil - Conexão USB" },
  { src: productImage5, alt: "Impressora Portátil - Uso Profissional" },
  { src: productImage6, alt: "Impressora Portátil - Use em Qualquer Lugar" },
];

export default function HeroSection() {
  const [, navigate] = useLocation();
  const [selectedIndex, setSelectedIndex] = useState(0);
  
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: "center" },
    [Autoplay({ delay: 4000, stopOnInteraction: false })]
  );

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      className="relative min-h-screen flex flex-col items-center justify-center px-4 pt-16 pb-8 overflow-hidden"
      data-testid="hero-section"
    >
      <div className="absolute inset-0 z-10 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-white/40 text-sm select-none"
            initial={{ 
              top: -20, 
              left: `${Math.random() * 100}%`,
              opacity: Math.random() * 0.5 + 0.2
            }}
            animate={{ 
              top: '100%',
              left: `${(Math.random() * 100)}%`,
              rotate: 360
            }}
            transition={{ 
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "linear",
              delay: Math.random() * 10
            }}
          >
            ❄
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background z-10 pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl animate-pulse-glow" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-pink-500/15 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: "1s" }} />
      <div className="absolute top-1/2 right-1/3 w-48 h-48 bg-orange-500/10 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: "2s" }} />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-20 text-center max-w-4xl mx-auto"
      >
        <div className="flex flex-wrap justify-center gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card/50 border border-border backdrop-blur-sm"
          >
            <img src={usaFlagImage} alt="USA Flag" className="w-5 h-4 object-cover rounded-sm" />
            <span className="text-sm text-muted-foreground">Produto Importado</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="relative inline-flex items-center gap-2 px-6 py-3 rounded-full bg-red-600/20 border border-red-500/40 backdrop-blur-md overflow-visible group"
          >
            <div className="absolute inset-0 bg-red-600/40 blur-2xl rounded-full animate-pulse scale-110" />
            <div className="absolute inset-0 bg-red-500/30 blur-3xl rounded-full animate-ping opacity-50" />
            <span className="relative text-base font-extrabold text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)] tracking-wide">
              🎄 Natal com 55% Off!
            </span>
          </motion.div>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight leading-tight"
        >
          <span className="text-foreground">A Impressora de Bolso que Imprime A4</span>
          <br />
          <span className="gradient-text text-glow">Sem Usar Uma Gota de Tinta</span>
        </motion.h1>

        </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, delay: 0.6 }}
        className="relative z-20 my-8 w-full max-w-lg"
      >
        <div className="relative">
          <div className="absolute inset-0 gradient-bg rounded-full blur-3xl opacity-20 scale-110 animate-pulse-glow" />
          
          <div className="relative overflow-hidden rounded-md" ref={emblaRef}>
            <div className="flex">
              {productImages.map((image, index) => (
                <div
                  key={index}
                  className="flex-[0_0_100%] min-w-0 flex items-center justify-center p-4"
                >
                  <motion.img
                    src={image.src}
                    alt={image.alt}
                    className="w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 object-contain drop-shadow-2xl rounded-md"
                    data-testid={`hero-product-image-${index}`}
                    initial={{ scale: 0.9, opacity: 0.5 }}
                    animate={{ 
                      scale: selectedIndex === index ? 1 : 0.9,
                      opacity: selectedIndex === index ? 1 : 0.5
                    }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={scrollPrev}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-card/80 border border-border/50 backdrop-blur-sm hover:bg-card transition-colors"
            data-testid="button-carousel-prev"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <button
            onClick={scrollNext}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-card/80 border border-border/50 backdrop-blur-sm hover:bg-card transition-colors"
            data-testid="button-carousel-next"
          >
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>
        </div>

        <div className="flex justify-center gap-2 mt-4">
          {productImages.map((_, index) => (
            <button
              key={index}
              onClick={() => emblaApi?.scrollTo(index)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                selectedIndex === index
                  ? "w-6 gradient-bg"
                  : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
              }`}
              data-testid={`carousel-dot-${index}`}
            />
          ))}
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.7 }}
        className="relative z-20 text-center mb-6"
      >
        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-purple-400 via-pink-500 to-orange-400 bg-clip-text text-transparent drop-shadow-sm">Impressora Térmica</span>
          <br />
          <span className="text-2xl sm:text-3xl md:text-4xl bg-gradient-to-r from-orange-300 via-yellow-200 to-orange-300 bg-clip-text text-transparent font-extrabold tracking-wide uppercase">Portátil</span>
        </h2>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.9 }}
        className="relative z-20 flex flex-col sm:flex-row gap-4 items-center"
      >
        <Button
          size="lg"
          className="gradient-bg glow-effect text-white font-semibold px-8 py-6 text-lg hover:scale-105 transition-transform"
          data-testid="button-buy-now"
          onClick={() => navigate("/checkout")}
        >
          Comprar Agora
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="px-8 py-6 text-lg border-border/50 backdrop-blur-sm"
          data-testid="button-learn-more"
          onClick={scrollToFeatures}
        >
          Saiba Mais
        </Button>
      </motion.div>
    </section>
  );
}
