import Header from "../components/layout/Header.jsx";
import Hero from "../components/sections/Hero.jsx";
import FeaturedMovies from "../components/sections/FeaturedMovies.jsx";
import Genres from "../components/sections/Genres.jsx";
import TopRatedMovies from "../components/sections/TopRatedMovies.jsx";
import Footer from "../components/layout/Footer.jsx";

function Home() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1}>
        <Hero />
        <FeaturedMovies />
        <Genres />
        <TopRatedMovies />
      </main>

      <Footer />
    </>
  );
}

export default Home;
