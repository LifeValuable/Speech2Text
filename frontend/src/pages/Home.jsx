import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import HeroSection from '../components/home/HeroSection';
import HowItWorksSection from '../components/home/HowItWorksSection';
import FeaturesSection from '../components/home/FeaturesSection';
import ReviewsSection from '../components/home/ReviewsSection';

const Home = () => {
  useEffect(() => { document.title = 'Transcriber Pro — Speech to Text'; }, []);

  return (
    <div className="min-h-screen bg-bg-primary bg-noise flex flex-col">
      <Helmet>
        <title>Transcriber Pro — Fast, accurate speech to text</title>
        <meta name="description" content="Upload audio and get accurate transcripts in minutes with speaker diarization, an inline editor, and multiple export formats." />
      </Helmet>
      <Nav />
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <ReviewsSection />
      <Footer />
    </div>
  );
};

export default Home;
