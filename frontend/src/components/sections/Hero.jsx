import { Link } from "react-router-dom";
import "../../styles/components/Hero.css";

function Hero() {
  return (
    <section className="hero">
      <div className="hero__content">
        <span className="hero__eyebrow">DESCUBRA O CINEMA</span>

        <h1>Histórias que merecem ser lembradas.</h1>

        <p>
          Descubra filmes, registre suas experiências e construa sua própria
          história cinematográfica.
        </p>

        <Link to="/filmes" className="hero__button">
          Explorar filmes
        </Link>
      </div>
    </section>
  );
}

export default Hero;
