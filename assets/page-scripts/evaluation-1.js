
    document.addEventListener('DOMContentLoaded', () => {
      // Mobile Menu
const hamburger = document.querySelector('.hamburger');
const mobileMenu = document.querySelector('.mobile-menu');
const closeMenu = document.querySelector('.close-menu');

if (hamburger && mobileMenu && closeMenu) {
  hamburger.addEventListener('click', () => {
    mobileMenu.classList.add('active');
    mobileMenu.classList.remove('translate-x-full');
  });

  closeMenu.addEventListener('click', () => {
    mobileMenu.classList.remove('active');
    mobileMenu.classList.add('translate-x-full');
  });
}

      // Navbar Scroll Effect
      const navbar = document.querySelector('.navbar');
      if (navbar) {
        window.addEventListener('scroll', () => {
          if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
          } else {
            navbar.classList.remove('scrolled');
          }
        });
      }

      // Particles.js
      if (document.getElementById('particles-js') && typeof particlesJS !== 'undefined') {
        particlesJS('particles-js', {
          particles: {
            number: { value: 100, density: { enable: true, value_area: 800 } },
            color: { value: '#3b82f6' },
            shape: { type: 'circle' },
            opacity: { value: 0.5, random: true },
            size: { value: 3, random: true },
            line_linked: { enable: true, distance: 150, color: '#3b82f6', opacity: 0.4, width: 1 },
            move: { enable: true, speed: 2, direction: 'none', random: false, straight: false, out_mode: 'out', bounce: false }
          },
          interactivity: {
            detect_on: 'canvas',
            events: { onhover: { enable: true, mode: 'grab' }, onclick: { enable: true, mode: 'push' }, resize: true },
            modes: { grab: { distance: 140, line_linked: { opacity: 1 } }, push: { particles_nb: 4 } }
          },
          retina_detect: true
        });
      }

      // GSAP Animations
      if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);

        document.querySelectorAll('.animate-slide-in').forEach((element) => {
          gsap.from(element, {
            opacity: 0,
            y: 50,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 80%',
              toggleActions: 'play none none none'
            }
          });
        });
      }

      // Vanilla Tilt
      if (typeof VanillaTilt !== 'undefined') {
        VanillaTilt.init(document.querySelectorAll('.tilt-card'), {
          max: 10,
          speed: 400,
          perspective: 1000
        });
      }

      // Back to Top Button
      const backToTop = document.querySelector('.back-to-top');
      if (backToTop) {
        window.addEventListener('scroll', () => {
          if (window.scrollY > 300) {
            backToTop.classList.remove('hidden');
            backToTop.classList.add('show');
          } else {
            backToTop.classList.remove('show');
            backToTop.classList.add('hidden');
          }
        });

        backToTop.addEventListener('click', () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }

      // Star Rating Logic
      const stars = document.querySelectorAll('.star-rating .fa-star');
      const ratingInput = document.getElementById('rating');
      stars.forEach(star => {
        star.addEventListener('click', () => {
          const value = star.getAttribute('data-value');
          ratingInput.value = value;
          stars.forEach(s => {
            if (s.getAttribute('data-value') <= value) {
              s.classList.add('active');
            } else {
              s.classList.remove('active');
            }
          });
        });
      });
    });


//     // تعطيل الزر الأيمن


// تعطيل اختصارات F12 و Ctrl+Shift+I و Ctrl+Shift+J و Ctrl+U

  
document.querySelectorAll('.star-rating .fa-star').forEach(star=>star.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();star.click();}}));
