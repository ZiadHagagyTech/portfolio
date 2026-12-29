document.addEventListener('DOMContentLoaded', () => {
  // Mobile Menu
  const hamburger = document.querySelector('.hamburger');
  const mobileMenu = document.querySelector('.mobile-menu');
  const closeMenu = document.querySelector('.close-menu');

  if (hamburger && mobileMenu && closeMenu) {
    hamburger.addEventListener('click', () => {
      mobileMenu.classList.add('active');
      hamburger.style.display = 'none';
    });

    closeMenu.addEventListener('click', () => {
      mobileMenu.classList.remove('active');
      hamburger.style.display = 'block';
    });

    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('active');
        hamburger.style.display = 'block';
      });
    });
  }

  // Navbar Scroll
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
  if (document.getElementById('particles-js') && window.innerWidth > 768 && typeof particlesJS !== 'undefined') {
    particlesJS('particles-js', {
      particles: {
        number: { value: 50, density: { enable: true, value_area: 800 } },
        color: { value: '#3b82f6' },
        shape: { type: 'circle' },
        opacity: { value: 0.5, random: true },
        size: { value: 3, random: true },
        line_linked: { enable: true, distance: 150, color: '#3b82f6', opacity: 0.4, width: 1 },
        move: { enable: true, speed: 1, direction: 'none', random: false, straight: false, out_mode: 'out', bounce: false }
      },
      interactivity: {
        detect_on: 'canvas',
        events: { onhover: { enable: true, mode: 'grab' }, onclick: { enable: true, mode: 'push' }, resize: true },
        modes: { grab: { distance: 140, line_linked: { opacity: 1 } }, push: { particles_nb: 4 } }
      },
      retina_detect: true
    });
  }

  // Typed.js
  if (document.querySelector('#typed-text') && typeof Typed !== 'undefined') {
    new Typed('#typed-text', {contentType: 'null',
      strings: window.PORTFOLIO_CONTENT?.typed?.["projects.html"] || ['Frontend Developer', 'Web Designer', 'WordPress Developer', 'Digital Solutions Creator'],
      typeSpeed: 50,
      backSpeed: 30,
      backDelay: 1000,
      loop: true
    });
  }

  // ===== تحميل المشاريع من JSON =====
  const container = document.getElementById('projects-container');

  (window.PORTFOLIO_CONTENT ? Promise.resolve(window.PORTFOLIO_CONTENT) : fetch('./data/projects.json').then(response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); }))
    .then(data => {
      const projects = (data.projects || []).filter(project => project.published !== false);

      projects.forEach(project => {
        const card = document.createElement('div');
        card.className = 'project-card bg-gray-800 rounded-xl shadow-lg hover:shadow-blue-500/70 transition-all duration-300 animate-slide-in';
        card.setAttribute('data-category', project.category || 'other');

        card.innerHTML = `
          <img src="" loading="lazy" alt="" class="w-full h-48 object-cover rounded-t-xl">
          <div class="p-6">
            <h3 class="text-xl font-semibold text-white mb-2"></h3>
            <p class="text-gray-400 mb-4"></p>
            <a href="#">
              <p style="color: #3b82f6; text-align: center; border: #3b82f6 dotted;">عرض تفاصيل الموقع</p>
            </a>
          </div>
        `;

        const img = card.querySelector('img');
        const safeURL = value => { try { const url = new URL(value, document.baseURI); return ['http:', 'https:'].includes(url.protocol) && (url.origin === location.origin || url.protocol === 'https:') ? url.href : null; } catch { return null; } };
        img.removeAttribute('src');
        const imageURL = project.image && (window.CMS_SAFE_URL?.(project.image, 'image') || safeURL(project.image));
        if (imageURL) img.src = imageURL;
        img.alt = project.title || '';window.frameProjectImage?.(img);
        card.querySelector('h3').textContent = project.title || '';
        card.querySelector('div > p').textContent = project.description || '';
        const link = card.querySelector('a');
        const projectLink = project.id ? (project.legacyPage || 'Landing/project.html?id='+encodeURIComponent(project.id)) : project.link;
        const preview = new URLSearchParams(location.search).get('cmsPreview') === '1';
        const destination = projectLink && projectLink !== '#' && safeURL(projectLink + (preview ? (projectLink.includes('?') ? '&' : '?')+'cmsPreview=1' : ''));
        if (destination) link.href = destination;
        else link.addEventListener('click', e => { e.preventDefault(); alert('تفاصيل هذا المشروع غير متاحة حاليًا.'); });
        container.appendChild(card);
      });

      // بعد تحميل المشاريع شغل الفلتر والأنيميشن
      initFilterAndAnimations();
    })
    .catch(error => {
      console.error('خطأ في تحميل المشاريع:', error);
      if (container) {
        container.innerHTML = '<p class="text-center text-red-400 col-span-full">حدث خطأ أثناء تحميل المشاريع</p>';
      }
    });

  function initFilterAndAnimations() {
    // GSAP Animations
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);

      document.querySelectorAll('.animate-slide-in').forEach((element) => {
        gsap.fromTo(element,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.4,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 90%',
              toggleActions: 'play none none none'
            }
          }
        );
      });
    }

    // Filtering
    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('.project-card');

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        filterButtons.forEach((btn) => {
          btn.classList.remove('active', 'bg-blue-500');
          btn.classList.add('bg-gray-800');
        });
        button.classList.add('active', 'bg-blue-500');
        button.classList.remove('bg-gray-800');

        const filter = button.getAttribute('data-filter');

        projectCards.forEach((card) => {
          const category = card.getAttribute('data-category');
          if (filter === 'all' || category === filter) {
            card.style.display = 'block';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // Back to Top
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
});

// تعطيل الزر الأيمن والاختصارات


