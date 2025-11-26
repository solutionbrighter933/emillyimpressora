import { motion } from "framer-motion";
import { Droplets, Sparkles, GlassWater, Minimize2, Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Droplets,
    title: "Mãos Sempre Secas",
    description: "O sistema de auto-torção (squeeze) espreme a esponja completamente com um único movimento. Você nunca mais toca na água suja.",
    color: "from-blue-400 to-cyan-500",
    animation: {
      animate: { 
        rotate: [0, 10, -10, 0],
        scale: [1, 1.1, 1]
      },
      transition: { duration: 2, repeat: Infinity, repeatDelay: 1 }
    }
  },
  {
    icon: Sparkles,
    title: "Absorção de Elite",
    description: "A cabeça em esponja PVA ou Microfibra suga líquidos derramados instantaneamente, sem deixar rastros ou fiapos.",
    color: "from-purple-400 to-violet-500",
    animation: {
      animate: { 
        scale: [1, 1.2, 1],
        opacity: [1, 0.8, 1]
      },
      transition: { duration: 2, repeat: Infinity, ease: "easeInOut" }
    }
  },
  {
    icon: GlassWater,
    title: "Vidros Cristalinos",
    description: "Esqueça o jornal e o limpa-vidros. Ele limpa espelhos, box de banheiro e janelas de carro sem deixar marcas.",
    color: "from-green-400 to-emerald-500",
    animation: {
      animate: { 
        scale: [1, 1.15, 1],
        opacity: [1, 0.8, 1]
      },
      transition: { duration: 2, repeat: Infinity, repeatDelay: 0.5 }
    }
  },
  {
    icon: Minimize2,
    title: "Compacto e Ninja",
    description: "Dobrável e leve, ele cabe na gaveta, no porta-luvas ou pendurado num ganchinho discreto.",
    color: "from-orange-400 to-red-500",
    animation: {
      animate: { 
        y: [0, -8, 0],
        rotate: [0, 5, -5, 0]
      },
      transition: { duration: 1.5, repeat: Infinity, repeatDelay: 0.5 }
    }
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative py-20 px-4 overflow-hidden"
      data-testid="features-section"
    >
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      <div className="absolute top-1/4 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 left-0 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl" />
      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <span className="inline-block px-4 py-1 rounded-full text-sm font-medium gradient-bg text-white mb-4">
            LIMPEZA DE ELITE
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
            <span className="gradient-text">Por que isso é</span>{" "}
            <span className="text-foreground">a ELITE</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 mt-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card
                className="group relative overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-border transition-all duration-300 h-full hover:shadow-lg hover:shadow-purple-500/10"
                data-testid={`feature-card-${index}`}
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-10`} />
                </div>
                <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${feature.color}`} />
                <CardContent className="p-6 sm:p-8 relative">
                  <div className="flex items-start gap-5">
                    <div className="shrink-0 relative">
                      <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} blur-xl opacity-40 scale-150`} />
                      <motion.div 
                        className={`relative inline-flex p-4 rounded-xl bg-gradient-to-br ${feature.color} shadow-lg`}
                        animate={feature.animation.animate}
                        transition={feature.animation.transition}
                      >
                        <feature.icon className="w-7 h-7 text-white" />
                      </motion.div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg sm:text-xl font-bold mb-3 text-foreground leading-tight">
                        {feature.title}
                      </h3>
                      <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <Card className="relative overflow-hidden bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-orange-500/10 border-border/50 hover:border-border transition-all duration-300">
            <div className="absolute inset-0 opacity-30">
              <div className="absolute top-0 left-1/4 w-32 h-32 bg-purple-500 rounded-full blur-3xl" />
              <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-orange-500 rounded-full blur-3xl" />
            </div>
            <CardContent className="p-6 sm:p-10 relative">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="shrink-0 relative">
                  <div className="absolute inset-0 gradient-bg blur-2xl opacity-50 scale-150" />
                  <motion.div 
                    className="relative inline-flex p-5 rounded-2xl gradient-bg shadow-xl"
                    animate={{ 
                      scale: [1, 1.1, 1],
                      rotate: [0, 5, -5, 0]
                    }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    <Package className="w-10 h-10 text-white" />
                  </motion.div>
                </div>
                <div className="text-center sm:text-left flex-1">
                  <h3 className="text-2xl sm:text-3xl font-bold mb-3 gradient-text">
                    SUA MÃO DIREITA NA LIMPEZA
                  </h3>
                  <p className="text-muted-foreground text-base sm:text-lg leading-relaxed">
                    Chega de torcer pano encardido e ficar com cheiro de produto químico na mão. Passou, limpou, puxou a alavanca, secou.{" "}
                    <span className="gradient-text font-bold">Simples assim</span>.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
