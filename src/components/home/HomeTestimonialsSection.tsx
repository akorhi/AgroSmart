import { Card } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Quote, Star, Sparkles } from "lucide-react";

export const TestimonialsSection = () => {
  const testimonials = [
    {
      quote: "Krishi Doctor helped me identify pink bollworm early. I acted in time and avoided major crop loss.",
      name: "Ramesh Vitthal Patil",
      location: "Akola, Maharashtra",
      profession: "Cotton & Soybean Farmer (12 acres)",
      image: "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=150",
      initials: "RP",
      rating: 5
    },
    {
      quote: "Weather alerts helped me choose the right spray time. I avoided spraying before rain and saved both money and effort.",
      name: "Sunita Rajendra Deshmukh",
      location: "Yavatmal, Maharashtra",
      profession: "Soybean Farmer (6 acres)",
      image: "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=150",
      initials: "SD",
      rating: 5
    },
    {
      quote: "With regular guidance from AI chat, I improved soil care and pest control. My orchard performance became more stable.",
      name: "Vijay Shankar Kumar",
      location: "Solapur, Maharashtra",
      profession: "Pomegranate Farmer (15 acres)",
      image: "https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=150",
      initials: "VK",
      rating: 5
    }
  ];

  const stats = [
    { value: "4.8/5", label: "User Rating" },
    { value: "92%", label: "Helpful Responses" },
    { value: "24/7", label: "Support Availability" },
  ];

  return (
    <section className="py-20 lg:py-28 bg-muted/50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 relative">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" />
            Farmer Feedback
          </div>
          
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Trusted by <span className="text-primary">Working Farmers</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Practical experiences shared by farmers using AgroSmart in real field conditions.
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-16">
          {testimonials.map((testimonial, index) => (
            <Card 
              key={index} 
              className="p-8 hover:shadow-xl transition-all duration-300 border border-border bg-card hover:border-primary/20 hover:-translate-y-1"
            >
              {/* Quote icon and rating */}
              <div className="flex items-center justify-between mb-6">
                <Quote className="w-10 h-10 text-primary/30" />
                <div className="flex gap-1">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-accent text-accent" />
                  ))}
                </div>
              </div>
              
              <blockquote className="text-muted-foreground mb-8 leading-relaxed">
                "{testimonial.quote}"
              </blockquote>
              
              <div className="flex items-center gap-4">
                <Avatar className="w-12 h-12 ring-2 ring-primary/20">
                  <AvatarImage src={testimonial.image} alt={testimonial.name} />
                  <AvatarFallback className="bg-primary/10 text-primary font-medium">
                    {testimonial.initials}
                  </AvatarFallback>
                </Avatar>
                
                <div>
                  <h4 className="font-display font-semibold text-foreground">{testimonial.name}</h4>
                  <p className="text-sm text-muted-foreground">{testimonial.location}</p>
                  <p className="text-sm text-primary font-medium">{testimonial.profession}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Stats Section */}
        <div className="flex flex-wrap justify-center gap-8 md:gap-16">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl md:text-5xl font-display font-bold text-primary mb-2">
                {stat.value}
              </div>
              <div className="text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
