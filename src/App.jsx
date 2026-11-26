import { useEffect, useRef, useState } from "react";
import SpotlightCard from "./components/SpotlightCard.jsx";

const categories = [
    {
        index: "01 / PLAY",
        title: "Games",
        description: "Playable builds, game jams and gameplay experiments.",
        status: "6 projects",
        href: "games.html",
        spotlight: "rgba(255, 45, 45, 0.9)"
    },
    {
        index: "02 / CODE",
        title: "Software",
        description: "Code-focused projects, systems and technical experiments.",
        status: "2 projects",
        href: "software.html",
        spotlight: "rgba(255, 0, 162, 0.85)"
    },
    {
        index: "03 / RENDER",
        title: "3D models & renders",
        description: "Models, materials and scenes from the digital workshop.",
        status: "Coming soon",
        href: "3d.html",
        soon: true,
        spotlight: "rgba(255, 69, 0, 0.8)"
    },
    {
        index: "04 / CANVAS",
        title: "Pixel art & illustration",
        description: "Sprites, visual studies and other handmade assets.",
        status: "Coming soon",
        href: "art.html",
        soon: true,
        spotlight: "rgba(255, 0, 162, 0.8)"
    },
    {
        index: "05 / LENS",
        title: "Photography",
        description: "Cars, places and small details worth pulling over for.",
        status: "Coming soon",
        href: "photography.html",
        soon: true,
        spotlight: "rgba(255, 69, 0, 0.8)"
    }
];

function useHomepageEffects() {
    useEffect(() => {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const activeFlashes = new WeakMap();
        const flashElements = document.querySelectorAll(".racecar-hover");
        const flashAnimations = new Set();

        const playNameFlash = (element) => {
            if (reducedMotion.matches || activeFlashes.has(element)) return;

            const flash = document.createElement("span");
            flash.className = "name-flash";
            flash.setAttribute("aria-hidden", "true");

            const bounds = element.getBoundingClientRect();
            flash.style.setProperty("--flash-top", `${bounds.top - 8}px`);
            flash.style.setProperty("--flash-height", `${bounds.height + 16}px`);
            flash.style.opacity = "0";
            document.body.append(flash);

            const flashWidth = flash.getBoundingClientRect().width;
            const animation = flash.animate(
                [
                    { transform: `translateX(${-flashWidth}px) skewX(-20deg)`, opacity: 0.9 },
                    { transform: `translateX(${document.documentElement.clientWidth + flashWidth}px) skewX(-20deg)`, opacity: 0.9 }
                ],
                { duration: 720, easing: "linear" }
            );

            const cleanup = () => {
                flash.remove();
                flashAnimations.delete(animation);
                if (activeFlashes.get(element) === animation) activeFlashes.delete(element);
            };

            animation.onfinish = cleanup;
            animation.oncancel = cleanup;
            activeFlashes.set(element, animation);
            flashAnimations.add(animation);
        };

        const flashListeners = [];
        flashElements.forEach((element) => {
            const onHover = () => playNameFlash(element);
            element.addEventListener("mouseenter", onHover);
            element.addEventListener("focus", onHover);
            flashListeners.push(() => {
                element.removeEventListener("mouseenter", onHover);
                element.removeEventListener("focus", onHover);
            });
        });

        const hero = document.querySelector(".intro-section");
        const spotlight = hero?.querySelector(".hero-spotlight");
        const canUsePointerLight = window.matchMedia(
            "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
        );
        let animationFrame = 0;
        let pointerX = 0;
        let pointerY = 0;

        const onPointerMove = (event) => {
            pointerX = event.clientX;
            pointerY = event.clientY;
            if (animationFrame) return;

            spotlight.classList.add("is-active");
            animationFrame = requestAnimationFrame(() => {
                const bounds = hero.getBoundingClientRect();
                spotlight.style.transform =
                    `translate3d(${pointerX - bounds.left}px, ${pointerY - bounds.top}px, 0) translate(-50%, -50%)`;
                animationFrame = 0;
            });
        };
        const onPointerLeave = () => {
            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
                animationFrame = 0;
            }
            spotlight.classList.remove("is-active");
        };

        if (hero && spotlight && canUsePointerLight.matches) {
            hero.addEventListener("pointermove", onPointerMove);
            hero.addEventListener("pointerleave", onPointerLeave);
        }

        return () => {
            flashListeners.forEach((removeListener) => removeListener());
            flashAnimations.forEach((animation) => animation.cancel());
            if (hero && spotlight && canUsePointerLight.matches) {
                hero.removeEventListener("pointermove", onPointerMove);
                hero.removeEventListener("pointerleave", onPointerLeave);
            }
            if (animationFrame) cancelAnimationFrame(animationFrame);
        };
    }, []);
}

function CategoryCard({ category }) {
    return (
        <div className="col-md-6 col-lg-4">
            <SpotlightCard
                className="category-card-spotlight"
                spotlightColor={category.spotlight}
                intensity={0.28}
                spotlightSize={300}
                softness={0.82}
                borderGlow={0.75}
                proximity={110}
                smoothing={0.24}
                style={{
                    "--spotlight-card-surface": "#171919",
                    "--spotlight-card-border": "rgba(255, 255, 255, 0.1)",
                    "--spotlight-card-shadow": "none"
                }}
            >
                <a className={`category-card${category.soon ? " category-card--soon" : ""}`} href={category.href}>
                    <span className="category-index">{category.index}</span>
                    <h3>{category.title}</h3>
                    <p>{category.description}</p>
                    <span className="category-status">
                        {category.status} <span aria-hidden="true">↗</span>
                    </span>
                </a>
            </SpotlightCard>
        </div>
    );
}

function PortfolioLanyard() {
    const stageRef = useRef(null);
    const [LanyardView, setLanyardView] = useState(null);
    const photo = "/images/profiel_celica.jpg";

    useEffect(() => {
        const probe = document.createElement("canvas");
        const context = probe.getContext("webgl2");
        if (!context) return undefined;

        context?.getExtension("WEBGL_lose_context")?.loseContext();
        let mounted = true;

        const loadLanyard = () => {
            import("./components/Lanyard.jsx")
                .then(({ default: Component }) => {
                    if (mounted) setLanyardView(() => Component);
                })
                .catch((error) => {
                    console.error("Could not load the portfolio Lanyard component.", error);
                });
        };

        const stage = stageRef.current;
        if (!stage || !("IntersectionObserver" in window)) {
            loadLanyard();
            return () => {
                mounted = false;
            };
        }

        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                observer.disconnect();
                loadLanyard();
            }
        }, { rootMargin: "160px" });
        observer.observe(stage);

        return () => {
            mounted = false;
            observer.disconnect();
        };
    }, []);

    return (
        <div className="about-lanyard-stage" ref={stageRef}>
            {LanyardView ? (
                <>
                    <LanyardView
                        frontImage={photo}
                        imageFit="cover"
                        cardColor="#f5f2e9"
                        finish="glossy"
                        size={0.62}
                        strapColor="#272b31"
                        strapWidth={0.62}
                        metal="graphite"
                        intro
                        interactive
                    />
                    <img className="visually-hidden" src={photo} alt="Fleur with her Toyota Celica" />
                </>
            ) : (
                <img className="lanyard-fallback" src={photo} alt="Fleur with her Toyota Celica" />
            )}
        </div>
    );
}

export default function App() {
    useHomepageEffects();

    return (
        <>
            <nav id="top" className="navbar navbar-expand-lg navbar-dark">
                <div className="container">
                    <a className="navbar-brand" href="#top" aria-label="Fleur Spannenberg home">
                        <span className="brand-mark">FS</span>
                        <span>Fleur Spannenberg</span>
                    </a>
                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#navbarNav"
                        aria-controls="navbarNav"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>
                    <div className="collapse navbar-collapse" id="navbarNav">
                        <ul className="navbar-nav ms-auto">
                            <li className="nav-item"><a className="nav-link" href="#about">About</a></li>
                            <li className="nav-item"><a className="nav-link" href="#projects">Projects</a></li>
                            <li className="nav-item"><a className="nav-link" href="balatro.html">Balatro mode</a></li>
                        </ul>
                    </div>
                </div>
            </nav>

            <header className="intro-section">
                <div className="hero-spotlight" aria-hidden="true"></div>
                <div className="container">
                    <p className="hero-kicker"><span></span> Software developer · car enthusiast</p>
                    <h1 className="display-4 racecar-hover">Fleur Spannenberg</h1>
                    <p className="lead">Software developer</p>
                    <a href="#projects" className="btn btn-primary btn-lg">View My Work</a>
                    <p className="hero-footnote">Games, code &amp; everything in between</p>
                </div>
            </header>

            <section id="about" className="about-section-bg py-5">
                <div className="container">
                    <div className="row">
                        <div className="col-md-6">
                            <p className="section-kicker">Behind the wheel</p>
                            <h2>About Me</h2>
                            <p>
                                Hi, I’m Fleur — a 22-year-old software development student with a passion for cars, video games, and art.
                                I'm currently a student at ROC van Twente in Enschede. At school we mostly focus on game development in Unity and C#. I also enjoy the creative side of game development; I know my way around Blender and Aseprite.
                                Besides game development I also have a love for photography and cars. I love going for drives and constantly fixing up the various ailments on my 26-year-old Toyota Celica.
                            </p>
                        </div>
                        <div className="col-md-6">
                            <div className="about-image-wrap">
                                {/* Lanyard experiment paused for now.
                                <PortfolioLanyard />
                                <span className="lanyard-hint">Drag to swing · click to flip</span>
                                */}
                                <img src="images/profiel_celica.jpg" alt="Fleur with her Toyota Celica" className="img-fluid rounded" />
                                <span className="image-caption">’00 Toyota Celica · work in progress</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section id="projects" className="projects-section py-5">
                <div className="container">
                    <p className="section-kicker text-center">Choose your work bay</p>
                    <h2 className="text-center mb-3">The project garage</h2>
                    <p className="garage-intro text-center">Different kinds of work, in their own corner of the garage.</p>
                    <div className="row category-grid">
                        {categories.map((category) => <CategoryCard key={category.href} category={category} />)}
                    </div>
                </div>
            </section>

            <footer className="footer py-3">
                <div className="container text-center">
                    <p>&copy; Fleur Spannenberg Portfolio</p>
                    <p>
                        <a href="mailto:fleur.spannenberg@gmail.com" className="text-decoration-none">
                            <i className="bi bi-envelope"></i> Email
                        </a>
                        <a href="https://github.com/flefra" className="text-decoration-none" target="_blank" rel="noopener noreferrer">
                            <i className="bi bi-github"></i> GitHub
                        </a>
                    </p>
                </div>
            </footer>
        </>
    );
}
