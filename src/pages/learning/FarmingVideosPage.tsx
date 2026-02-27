import { useState, useEffect, type KeyboardEvent } from "react";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Video, 
  Play, 
  BookOpen,
  Sprout,
  Bug,
  Droplets,
  Sun,
  Search
} from "lucide-react";

interface VideoData {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: string;
  youtubeUrl: string;
}

const getYouTubeVideoId = (url: string) => {
  const trimmed = url.trim();
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1];

  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (watchMatch) return watchMatch[1];

  const embedMatch = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch) return embedMatch[1];

  return "";
};

const getVideoThumbnail = (video: VideoData) => {
  const videoId = getYouTubeVideoId(video.youtubeUrl);
  if (videoId) {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  }
  return video.thumbnail;
};

const Videos = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [filteredVideos, setFilteredVideos] = useState<VideoData[]>([]);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);

  const categories = [
    { name: "All", icon: BookOpen },
    { name: "Crop Management", icon: Sprout },
    { name: "Pest Control", icon: Bug },
    { name: "Irrigation", icon: Droplets },
    { name: "Seasonal Tips", icon: Sun }
  ];

  const curatedVideos: VideoData[] = [
    {
      id: "1",
      title: "Organic Wheat Farming - Complete Guide",
      description: "Step-by-step guide to organic wheat farming with soil preparation, pest control, and irrigation tips.",
      thumbnail: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400",
      category: "Crop Management",
      youtubeUrl: "https://youtu.be/141CXYcO4GI"
    },
    {
      id: "2",
      title: "6 Methods of Organic Pest Control",
      description: "Effective organic pest control methods without harmful pesticides for your farm.",
      thumbnail: "https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=400",
      category: "Pest Control",
      youtubeUrl: "https://youtu.be/qSecJMli-Cc"
    },
    {
      id: "3",
      title: "Microirrigation & Water Conservation",
      description: "Learn about modern irrigation techniques and water-saving strategies for agriculture.",
      thumbnail: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=400",
      category: "Irrigation",
      youtubeUrl: "https://youtu.be/VkoruYK6dPY"
    },
    {
      id: "4",
      title: "Sheep Farming for Beginners 2025",
      description: "Complete guide to starting livestock farming with step-by-step instructions.",
      thumbnail: "https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400",
      category: "Seasonal Tips",
      youtubeUrl: "https://youtu.be/DZSYD4n-HT0"
    },
    {
      id: "5",
      title: "Managing Weeds on the Farm",
      description: "General approach to weed management, cultivation tools, and long-term strategies.",
      thumbnail: "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400",
      category: "Crop Management",
      youtubeUrl: "https://youtu.be/A2gG7CCIIuc"
    },
    {
      id: "6",
      title: "Starting a Mushroom Farm in 2025",
      description: "Learn how to start and manage a profitable mushroom farming business.",
      thumbnail: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400",
      category: "Crop Management",
      youtubeUrl: "https://youtu.be/UQrpo4TzLpU"
    },
    {
      id: "7",
      title: "Tomato Pests & Organic Solutions",
      description: "Fix tomato pest and disease problems with organic methods and home remedies.",
      thumbnail: "https://images.unsplash.com/photo-1595622473088-d7e3676c8181?w=400",
      category: "Pest Control",
      youtubeUrl: "https://youtu.be/6db7a5Hum_I"
    },
    {
      id: "8",
      title: "Next Generation Farming Technologies",
      description: "Discover cutting-edge agricultural technology and precision farming methods.",
      thumbnail: "https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=400",
      category: "Irrigation",
      youtubeUrl: "https://youtu.be/GbMQ5LnrJ7s"
    },
    {
      id: "9",
      title: "How to Install and Set Up Drip Irrigation",
      description: "Practical field walkthrough for setting up a drip irrigation system with maintenance tips.",
      thumbnail: "",
      category: "Irrigation",
      youtubeUrl: "https://www.youtube.com/watch?v=HNnOyxt0-o8"
    },
    {
      id: "10",
      title: "Sustainable Farming: Compost Making Tutorial",
      description: "Learn compost preparation methods to improve soil structure and reduce input costs.",
      thumbnail: "",
      category: "Crop Management",
      youtubeUrl: "https://www.youtube.com/watch?v=uOtxfWoM8p8"
    },
    {
      id: "11",
      title: "Organic Seed Production Tutorial",
      description: "Seed production basics for farmers focusing on quality, purity, and storage.",
      thumbnail: "",
      category: "Crop Management",
      youtubeUrl: "https://www.youtube.com/watch?v=JE9v0PKbHac"
    },
    {
      id: "12",
      title: "From Seed to Harvest: Organic Vegetable Farming",
      description: "Long-form guide for planning, planting, and harvesting organic vegetables at home.",
      thumbnail: "",
      category: "Crop Management",
      youtubeUrl: "https://www.youtube.com/watch?v=qsn0iFnG-Kc"
    },
    {
      id: "13",
      title: "Build Your Own PVC Drip Irrigation System",
      description: "DIY drip irrigation setup using PVC with practical low-cost implementation ideas.",
      thumbnail: "",
      category: "Irrigation",
      youtubeUrl: "https://www.youtube.com/watch?v=QxyLrGRj3gE"
    },
    {
      id: "14",
      title: "DIY Solar Drip Irrigation for Smallholders",
      description: "Automate watering using solar-assisted drip irrigation for efficient water use.",
      thumbnail: "",
      category: "Irrigation",
      youtubeUrl: "https://www.youtube.com/watch?v=wR9PAgawjLU"
    },
    {
      id: "15",
      title: "Drip Irrigation Fundamentals",
      description: "Understand drip tape placement, filtration, and pressure management for better crop health.",
      thumbnail: "",
      category: "Irrigation",
      youtubeUrl: "https://www.youtube.com/watch?v=S_9eLY2q_Yc"
    },
    {
      id: "16",
      title: "Fly Management in Organic Dairy Pasture",
      description: "Integrated pest management strategies for controlling flies in pasture-based systems.",
      thumbnail: "",
      category: "Pest Control",
      youtubeUrl: "https://www.youtube.com/watch?v=xETp4ioAczA"
    }
  ];

  useEffect(() => {
    filterVideos();
  }, [selectedCategory, searchQuery]);

  const filterVideos = () => {
    let filtered = curatedVideos;

    if (selectedCategory !== "All") {
      filtered = filtered.filter(video => video.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(video => 
        video.title.toLowerCase().includes(query) ||
        video.description.toLowerCase().includes(query) ||
        video.category.toLowerCase().includes(query)
      );
    }

    setFilteredVideos(filtered);
  };

  const handleCategoryClick = (categoryName: string) => {
    setSelectedCategory(categoryName);
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      filterVideos();
    }
  };

  return (
    <div className="app-page">
      <Header />

      <div className="app-main">
        <div className="max-w-6xl mx-auto">
          <SectionHeader
            icon={Video}
            badge="Learning Library"
            title="Educational Videos"
            description="Watch curated farming tutorials and practical crop-management content."
          />

          {/* Search Bar */}
          <Card className="p-6 mb-8">
            <div className="flex gap-2 max-w-2xl mx-auto">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Search for farming videos..."
                className="flex-1"
              />
              <Button onClick={filterVideos} className="gap-2">
                <Search className="w-4 h-4" />
                Search
              </Button>
            </div>
          </Card>

          {/* Categories */}
          <div className="flex flex-wrap gap-2 mb-8 justify-center">
            {categories.map((category, index) => {
              const IconComponent = category.icon;
              return (
                <Button
                  key={index}
                  variant={selectedCategory === category.name ? "default" : "outline"}
                  className="gap-2"
                  onClick={() => handleCategoryClick(category.name)}
                >
                  <IconComponent className="w-4 h-4" />
                  {category.name}
                </Button>
              );
            })}
          </div>

          {/* Videos Grid */}
          {filteredVideos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVideos.map((video) => (
                <Card 
                  key={video.id} 
                  className="overflow-hidden hover:shadow-lg transition-all duration-200 group cursor-pointer"
                >
                  <div className="relative aspect-video">
                    {playingVideoId === video.id ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${getYouTubeVideoId(video.youtubeUrl)}?autoplay=1&rel=0`}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : (
                      <>
                        <img
                          src={getVideoThumbnail(video)}
                          alt={video.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPlayingVideoId(video.id)}
                          className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-colors flex items-center justify-center"
                          aria-label={`Play ${video.title}`}
                        >
                          <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Play className="w-8 h-8 text-gray-800 ml-1" fill="currentColor" />
                          </div>
                        </button>
                      </>
                    )}
                    {playingVideoId === video.id && (
                      <div className="absolute right-2 top-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-8 px-2 text-xs"
                          onClick={() => setPlayingVideoId(null)}
                        >
                          Close
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {video.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {video.description}
                    </p>
                    <div className="pt-2">
                      <span className="inline-block px-3 py-1 bg-primary/10 text-primary text-xs rounded-full">
                        {video.category}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <Video className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Videos Found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery ? "Try a different search term or select a category to explore farming videos" : "Select a category or search to discover educational farming content"}
              </p>
            </Card>
          )}
        </div>
      </div>
      <MobileNav />
    </div>
  );
};

export default Videos;
