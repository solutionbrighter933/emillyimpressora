import { motion } from "framer-motion";
import { Bath, ChefHat, GlassWater, Car } from "lucide-react";

const benefits = [
  {
    icon: Bath,
    title: "Box de Banheiro",
    description: "Adeus marcas de água! Limpe o box, espelhos e azulejos em segundos, deixando tudo cristalino.",
    gradient: "from-purple-500/20 to-pink-500/20",
  },
  {
    icon: ChefHat,
    title: "Cozinha",
    description: "Pias, bancadas de pedra e superfícies. Passou, limpou, secou. Sem esforço.",
    gradient: "from-pink-500/20 to-orange-500/20",
  },
  {
    icon: GlassWater,
    title: "Mesas e Janelas",
    description: "Mesas de vidro e janelas sem marcas. Esqueça o jornal e o limpa-vidros tradicional.",
    gradient: "from-orange-500/20 to-yellow-500/20",
  },
  {
    icon: Car,
    title: "No Carro",
    description: "Painel e vidros do carro impecáveis. Compacto o suficiente para caber no porta-luvas.",
    gradient: "from-yellow-500/20 to-purple-500/20",
  },
];

export default function BenefitsSection() {
  return (
    <section
      id="benefits"
      className="relative py-20 px-4 overflow-hidden"
      data-testid="benefits-section"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Onde Ele <span className="gradient-text">Brilha</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            A ferramenta definitiva para limpeza rápida em qualquer ambiente
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {benefits.map((benefit, index) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              className="group relative"
              data-testid={`benefit-item-${index}`}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${benefit.gradient} rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl`} />
              <div className="relative flex items-start gap-5 p-6 rounded-md bg-card/30 border border-border/50 backdrop-blur-sm group-hover:border-border/80 transition-colors">
                <div className="shrink-0">
                  <div className="p-3 rounded-md gradient-bg">
                    <benefit.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2 text-foreground">
                    {benefit.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
