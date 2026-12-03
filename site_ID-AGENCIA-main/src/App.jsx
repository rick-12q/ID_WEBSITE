import Contato from './components/Contato.jsx';
import Depoimentos from './components/Depoimentos.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Jornada from './components/Jornada.jsx';
import Manifesto from './components/Manifesto.jsx';
import Portfolio from './components/Portfolio.jsx';
import Publico from './components/Publico.jsx';
import Servicos from './components/Servicos.jsx';
import Sobre from './components/Sobre.jsx';

export default function App() {
  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Header />
      <main id="conteudo">
        <Hero />
        <Manifesto />
        <Publico />
        <Servicos />
        <Jornada />
        <Portfolio />
        <Sobre />
        <Depoimentos />
        <Contato />
      </main>
      <Footer />
    </>
  );
}
