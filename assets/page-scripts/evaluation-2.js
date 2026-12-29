import { secureDatabaseWrite, guardSubmission, noteSubmission } from '../firebase-security.js';

    
    

    // Your web app's Firebase configuration
    const firebaseConfig = {
      apiKey: "AIzaSyCXSRLlvybesZPaGl_nO1Sid4k5-vvL4No",
      authDomain: "ziad-hagagy---portfolio.firebaseapp.com",
      databaseURL: "https://ziad-hagagy---portfolio-default-rtdb.firebaseio.com",
      projectId: "ziad-hagagy---portfolio",
      storageBucket: "ziad-hagagy---portfolio.firebasestorage.app",
      messagingSenderId: "625251326898",
      appId: "1:625251326898:web:0315aa72da7612e10562ab"
    };

    // Initialize Firebase
    
    function cairoDateKey(date) {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
      }).formatToParts(date).map(part => [part.type, part.value]));
      return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
    }

    async function saveRecord(path, payload) {
      const name = payload.name.normalize('NFC').replace(/\s+/g, ' ').trim();
      if (!name || name.length > 120 || /[.$#\[\]/\u0000-\u001F\u007F]/.test(name)) {
        throw new Error('INVALID_NAME_KEY');
      }
      // The key is the submission time in Cairo; a numeric suffix is only used
      // if another record already occupies the same second.
      const dateKey = cairoDateKey(new Date());
      const body = JSON.stringify({...payload, name, sentAt: {'.sv': 'timestamp'}});
      const headers={'Content-Type':'application/json'};
      const signal = AbortSignal.timeout(15000);
      for (let attempt = 1; attempt <= 5; attempt++) {
        const key = attempt === 1 ? dateKey : `${dateKey} (${attempt})`;
        try { if(await secureDatabaseWrite(firebaseConfig,`${path}/${name}/submissions/${key}`,JSON.parse(body))) return; } catch(err) { if(err.code==="PERMISSION_DENIED" && attempt<5) continue; throw err; }
        const url = `${firebaseConfig.databaseURL}/${path}/${encodeURIComponent(name)}/submissions/${encodeURIComponent(key)}.json`;
        const response = await fetch(url, {
          method: 'PUT', headers, body, signal
        });
        if (response.ok) return response.json();
        // The create-only rule also rejects occupied keys. Retry only after
        // a definite permission rejection, never after timeout/network failure.
        if (![401, 403].includes(response.status) || attempt === 5) {
          throw new Error(`Firebase HTTP ${response.status}`);
        }
      }
    }

    // Handle form submission
    const feedbackForm = document.getElementById('feedbackForm');
    if (feedbackForm) {
      feedbackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if(!guardSubmission(e.currentTarget)) return;

        // Get form values
        let name = document.getElementById('name').value.trim();
        const rating = document.getElementById('rating').value;
        const comment = document.getElementById('comment').value.trim();

        // Validate rating
        if (!name || !/^[1-5]$/.test(rating)) {
          alert('يرجى اختيار تقييم بالنجوم.');
          return;
        }

        if (name.length > 120 || !comment || comment.length > 4000) { alert('يرجى التحقق من طول الاسم والنص.'); return; }
        const submitButton = e.currentTarget.querySelector('button[type="submit"]');
        if (submitButton.disabled) return;
        submitButton.disabled = true;
        try {
          await saveRecord("feedback", {
            name,
            rating,
            comment
          });

          noteSubmission(feedbackForm);
          // Show success message
          alert('تم إرسال التقييم بنجاح! شكرًا على رأيك.');
          feedbackForm.reset();
          document.querySelectorAll('.star-rating .fa-star').forEach(star => star.classList.remove('active'));
        } catch (error) {
          // Show error message
          alert(error.message === 'INVALID_NAME_KEY' ? 'يرجى كتابة الاسم دون الرموز الخاصة مثل النقطة أو الشرطة المائلة.' : 'تعذر تأكيد إرسال التقييم. يرجى المحاولة مرة أخرى بعد التحقق من الاتصال.');
          console.error('Error saving to Firebase:', error);
        } finally {
          submitButton.disabled = false;
        }
      });
    }
  