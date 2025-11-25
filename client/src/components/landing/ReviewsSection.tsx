import { useState } from "react";
import { motion } from "framer-motion";
import { Star, Camera, Send, Instagram, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogClose,
  DialogTitle,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useToast } from "@/hooks/use-toast";

import profileAcaettano from "@assets/Imagem do WhatsApp de 2025-11-25 à(s) 13.10.41_6625a740_1764087338846.jpg";
import profileByaguerra from "@assets/Imagem do WhatsApp de 2025-11-25 à(s) 13.10.41_8da7cfb8_1764087338848.jpg";
import profileAnnaDiaas from "@assets/Imagem do WhatsApp de 2025-11-25 à(s) 13.10.42_30151bad_1764087338850.jpg";
import reviewPhoto1 from "@assets/prod1_1764087539024.png";
import reviewPhoto2 from "@assets/prod2_1764087539023.png";
import reviewPhoto3 from "@assets/prod5_1764087719585.png";
import reviewPhoto4 from "@assets/prod6_1764087719584.png";
import reviewPhoto5 from "@assets/prod3_1764087859329.png";
import reviewPhoto6 from "@assets/prod4_1764087859328.png";

const existingReviews = [
  {
    id: 1,
    username: "@acaettano_",
    instagramUrl: "https://www.instagram.com/acaettano_?igsh=aDJiaHBzMWdnbzZ6",
    avatar: profileAcaettano,
    comment: "Fiquei surpresa com o quão quente ele fica. Tentei usá-lo e achei que a bateria tinha acabado, mas foi apenas erro meu. Ótimo para quando você não tem acesso a um micro-ondas e quer uma refeição quente. Não jogue o manual de instruções fora. Preciso ver se há mais recipientes para alimentos, porque um só não é suficiente se você for preguiçoso para lavar louça como eu. rsrs. Funciona muito bem.",
    photos: [reviewPhoto1, reviewPhoto2],
    date: "2025-11-15 14:30",
    rating: 5,
  },
  {
    id: 2,
    username: "@byaguerra_",
    instagramUrl: "https://www.instagram.com/byaguerra_?igsh=MWx6ZWR5N203bGJoaQ==",
    avatar: profileByaguerra,
    comment: "Vem com sua própria tigela e estojo para transporte, esquenta muito bem! bem feita e de ótima qualidade, não derrama o conteúdo da tigela, adorei para usar no trabalho, todos os meus colegas ficaram com inveja.",
    photos: [reviewPhoto3, reviewPhoto4],
    date: "2025-11-08 16:37",
    rating: 5,
  },
  {
    id: 3,
    username: "@anna.diaas_",
    instagramUrl: "https://www.instagram.com/anna.diaas_?igsh=MXY4NDY1emd4Z2Vwbg==",
    avatar: profileAnnaDiaas,
    comment: "Este foi um presente de aniversário para a minha filha e ela ficou super feliz! agora ele pode levar sobras de comida fria e reaquecê-las enquanto tá no trabalho para ter uma refeição caseira quentinha.",
    photos: [reviewPhoto5, reviewPhoto6],
    date: "2025-11-21 17:38",
    rating: 5,
  },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${
            star <= rating
              ? "fill-yellow-400 text-yellow-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: typeof existingReviews[0] }) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <>
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-start gap-3 mb-3">
            <a
              href={review.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              <Avatar className="w-10 h-10 ring-2 ring-pink-500/50 hover:ring-pink-500 transition-all">
                <AvatarImage src={review.avatar} alt={review.username} />
                <AvatarFallback>{review.username[1]?.toUpperCase()}</AvatarFallback>
              </Avatar>
            </a>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={review.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-sm hover:text-pink-400 transition-colors flex items-center gap-1"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  {review.username}
                </a>
                <StarRating rating={review.rating} />
              </div>
              <p className="text-xs text-muted-foreground">{formatDate(review.date)}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            {review.comment}
          </p>
          <div className="flex gap-2">
            {review.photos.length > 0 ? (
              review.photos.map((photo, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedPhoto(photo)}
                  className="w-12 h-12 rounded-md overflow-hidden border border-border/50 hover:border-pink-500/50 transition-colors cursor-pointer"
                  data-testid={`review-photo-${review.id}-${idx}`}
                >
                  <img
                    src={photo}
                    alt={`Foto ${idx + 1} da avaliação`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))
            ) : null}
            {Array.from({ length: 2 - review.photos.length }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="w-12 h-12 rounded-md border border-dashed border-border/50 flex items-center justify-center"
              >
                <Camera className="w-4 h-4 text-muted-foreground/50" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden bg-background/95 backdrop-blur-sm border-border" aria-describedby={undefined}>
          <VisuallyHidden>
            <DialogTitle>Foto da avaliação</DialogTitle>
          </VisuallyHidden>
          <div className="relative">
            <DialogClose className="absolute top-2 right-2 z-10 p-2 rounded-full bg-background/80 hover:bg-background border border-border transition-colors">
              <X className="w-5 h-5" />
            </DialogClose>
            {selectedPhoto && (
              <img
                src={selectedPhoto}
                alt="Foto ampliada"
                className="w-full h-auto max-h-[80vh] object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function ReviewsSection() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [showSignupDialog, setShowSignupDialog] = useState(false);
  const [signupData, setSignupData] = useState({
    email: "",
    phone: "",
    cpf: "",
    birthDate: "",
    cep: "",
    password: "",
  });
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [formData, setFormData] = useState({
    comment: "",
    instagram: "",
    orderNumber: "",
  });
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [photos, setPhotos] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!signupData.email || !signupData.phone || !signupData.cpf || 
        !signupData.birthDate || !signupData.cep || !signupData.password) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos.",
        variant: "destructive",
      });
      return;
    }
    
    setIsSigningUp(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsSigningUp(false);
    
    toast({
      title: "Servidores sobrecarregados",
      description: "No momento estamos com os servidores sobrecarregados, tente novamente mais tarde.",
      variant: "destructive",
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newPhotos = Array.from(e.target.files).slice(0, 2);
      setPhotos(newPhotos);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.comment.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Por favor, escreva seu comentário.",
        variant: "destructive",
      });
      return;
    }
    
    if (!formData.orderNumber.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Por favor, informe o número do seu pedido.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: "Avaliação enviada!",
      description: "Obrigado por compartilhar sua experiência. Sua avaliação será analisada.",
    });
    
    setFormData({ comment: "", instagram: "", orderNumber: "" });
    setRating(5);
    setPhotos([]);
    setShowForm(false);
    setIsSubmitting(false);
  };

  return (
    <section
      id="reviews"
      className="relative py-20 px-4 overflow-hidden"
      data-testid="reviews-section"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Avaliações do <span className="gradient-text">Produto</span>
          </h2>
          
          <div className="flex items-center justify-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <span className="text-4xl font-bold gradient-text">4.9</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="w-5 h-5 fill-yellow-400 text-yellow-400"
                  />
                ))}
              </div>
            </div>
          </div>
          <p className="text-muted-foreground">
            (284 avaliações)
          </p>
          <p className="text-sm text-pink-400 mt-2">
            (Avaliações mais recentes!)
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSignupDialog(true)}
            className="mt-3 border-pink-500/50 text-pink-400 hover:bg-pink-500/10"
            data-testid="button-ver-mais"
          >
            Ver Mais
          </Button>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {existingReviews.map((review, index) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <ReviewCard review={review} />
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex justify-center"
        >
          {!showForm ? (
            <Button
              onClick={() => setShowForm(true)}
              className="gradient-bg glow-effect text-white font-semibold px-6 py-5"
              data-testid="button-write-review"
            >
              <Star className="w-4 h-4 mr-2" />
              Escrever Avaliação
            </Button>
          ) : (
            <Card className="w-full max-w-xl bg-card/50 border-border/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4 text-center">
                  Compartilhe sua experiência
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-sm text-muted-foreground mb-1.5 block">
                      Sua avaliação <span className="text-red-400">*</span>
                    </label>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="p-1 transition-transform hover:scale-110"
                          data-testid={`rating-star-${star}`}
                        >
                          <Star
                            className={`w-7 h-7 transition-colors ${
                              star <= (hoverRating || rating)
                                ? "fill-yellow-400 text-yellow-400"
                                : "fill-muted text-muted-foreground/30"
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-muted-foreground self-center">
                        {rating} estrela{rating !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm text-muted-foreground mb-1.5 block">
                      Seu comentário <span className="text-red-400">*</span>
                    </label>
                    <Textarea
                      placeholder="Conte como foi sua experiência com o produto..."
                      value={formData.comment}
                      onChange={(e) =>
                        setFormData({ ...formData, comment: e.target.value })
                      }
                      className="min-h-[100px] resize-none"
                      data-testid="input-review-comment"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground mb-1.5 block">
                        Seu @ do Instagram
                      </label>
                      <div className="relative">
                        <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="@seuusuario"
                          value={formData.instagram}
                          onChange={(e) =>
                            setFormData({ ...formData, instagram: e.target.value })
                          }
                          className="pl-9"
                          data-testid="input-review-instagram"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground mb-1.5 block">
                        Nº do Pedido <span className="text-red-400">*</span>
                      </label>
                      <Input
                        placeholder="Ex: 12345"
                        value={formData.orderNumber}
                        onChange={(e) =>
                          setFormData({ ...formData, orderNumber: e.target.value })
                        }
                        data-testid="input-review-order"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm text-muted-foreground mb-1.5 block">
                      Anexar fotos (máx. 2)
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 px-4 py-2 rounded-md border border-dashed border-border cursor-pointer hover:border-pink-500/50 transition-colors">
                        <Camera className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {photos.length > 0
                            ? `${photos.length} foto(s) selecionada(s)`
                            : "Escolher fotos"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handlePhotoChange}
                          className="hidden"
                          data-testid="input-review-photos"
                        />
                      </label>
                    </div>
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowForm(false)}
                      className="flex-1"
                      data-testid="button-cancel-review"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 gradient-bg text-white"
                      data-testid="button-submit-review"
                    >
                      {isSubmitting ? (
                        "Enviando..."
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Enviar Avaliação
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>

      <Dialog open={showSignupDialog} onOpenChange={setShowSignupDialog}>
        <DialogContent className="max-w-md bg-background/95 backdrop-blur-sm border-border" aria-describedby={undefined}>
          <VisuallyHidden>
            <DialogTitle>Criar conta</DialogTitle>
          </VisuallyHidden>
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-xl font-bold mb-1">Criar Conta</h3>
              <p className="text-sm text-muted-foreground">
                Crie sua conta para ver todas as avaliações
              </p>
            </div>
            
            <form onSubmit={handleSignup} className="space-y-3">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  E-mail <span className="text-red-400">*</span>
                </label>
                <Input
                  type="email"
                  placeholder="seu@email.com"
                  value={signupData.email}
                  onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                  data-testid="input-signup-email"
                />
              </div>
              
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  Telefone <span className="text-red-400">*</span>
                </label>
                <Input
                  type="tel"
                  placeholder="(00) 00000-0000"
                  value={signupData.phone}
                  onChange={(e) => setSignupData({ ...signupData, phone: e.target.value })}
                  data-testid="input-signup-phone"
                />
              </div>
              
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  CPF <span className="text-red-400">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="000.000.000-00"
                  value={signupData.cpf}
                  onChange={(e) => setSignupData({ ...signupData, cpf: e.target.value })}
                  data-testid="input-signup-cpf"
                />
              </div>
              
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  Data de Nascimento <span className="text-red-400">*</span>
                </label>
                <Input
                  type="date"
                  value={signupData.birthDate}
                  onChange={(e) => setSignupData({ ...signupData, birthDate: e.target.value })}
                  data-testid="input-signup-birthdate"
                />
              </div>
              
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  CEP <span className="text-red-400">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="00000-000"
                  value={signupData.cep}
                  onChange={(e) => setSignupData({ ...signupData, cep: e.target.value })}
                  data-testid="input-signup-cep"
                />
              </div>
              
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  Criar Senha <span className="text-red-400">*</span>
                </label>
                <Input
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={signupData.password}
                  onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                  data-testid="input-signup-password"
                />
              </div>
              
              <Button
                type="submit"
                disabled={isSigningUp}
                className="w-full gradient-bg text-white font-semibold"
                data-testid="button-signup-submit"
              >
                {isSigningUp ? "Processando..." : "Continuar"}
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
