
    // Navbar toggle for mobile
    const toggle = document.getElementById('navbarToggle');
    const links = document.getElementById('navbarLinks');
    toggle.onclick = () => {
      links.classList.toggle('open');
    };

    // Popup for gallery images
    document.querySelectorAll('.gallery img, .project-image-main').forEach(function(img) {
      img.addEventListener('click', function() {
        if(document.getElementById('popup-img')) return;
        var overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.inset = 0;
        overlay.style.background = 'rgba(0,0,0,0.97)';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.zIndex = 9999;
        overlay.onclick = function(){ overlay.remove(); };
        var imgEl = document.createElement('img');
        imgEl.src = img.src;
        imgEl.style.maxWidth = '98vw';
        imgEl.style.maxHeight = '92vh';
        imgEl.style.borderRadius = '12px';
        imgEl.style.boxShadow = '0 0 40px 8px #2396ffcc, 0 0 80px 5px #53b8fd99';
        imgEl.id = 'popup-img';
        overlay.appendChild(imgEl);
        document.body.appendChild(overlay);
      });
    });

    // اجعل المودال لا يظهر عند تحميل الصفحة
    document.getElementById("modal").style.display = "none";

    // عند الضغط على زر "زيارة الموقع" فقط يظهر المودال
    document.getElementById("visitSiteBtn")?.addEventListener("click", function(e){
      if(this.getAttribute("href") !== "#") return;
      e.preventDefault();
      document.getElementById("modal").style.display = "flex";
    });

    function closeModal() {
      document.getElementById("modal").style.display = "none";
    }


      // تعطيل الزر الأيمن


// تعطيل اختصارات F12 و Ctrl+Shift+I و Ctrl+Shift+J و Ctrl+U

  
document.querySelectorAll("[data-close-modal]").forEach(b=>b.addEventListener("click",closeModal));
