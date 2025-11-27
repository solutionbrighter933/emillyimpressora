import { motion } from "framer-motion";
import { Printer, FileText, Gauge, Monitor, Ruler, Weight } from "lucide-react";

const specifications = [
  { icon: Printer, label: "Modelo", value: "iDPRT MT610", subtext: "Inkless Edition" },
  { icon: FileText, label: "Papel", value: "A4 Térmico", subtext: "Folha ou Rolo" },
  { icon: Gauge, label: "Velocidade", value: "~15mm/s", subtext: "Impressão Rápida" },
  { icon: Monitor, label: "Compatível", value: "Multi-OS", subtext: "Win/Mac/iOS/Android" },
  { icon: Ruler, label: "Tamanho", value: "26cm", subtext: "Menor que régua 30cm" },
  { icon: Weight, label: "Peso", value: "~500g", subtext: "Ultraleve" },
];

export default function SpecificationsSection() {
  return (
    <section
      id="specs"
      className="relative py-20 px-4 overflow-hidden"
      data-testid="specifications-section"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-background via-card/30 to-background" />
      
      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Especificações <span className="gradient-text">Técnicas</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Detalhes que fazem toda a diferença
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {specifications.map((spec, index) => (
            <motion.div
              key={spec.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="gradient-border p-4 text-center group"
              data-testid={`spec-item-${index}`}
            >
              <div className="relative z-10">
                <div className="inline-flex p-2 rounded-md bg-background/50 mb-3">
                  <spec.icon className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                  {spec.label}
                </p>
                <p className="text-lg font-semibold text-foreground mb-1">
                  {spec.value}
                </p>
                <p className="text-xs text-muted-foreground">
                  {spec.subtext}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
