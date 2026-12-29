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
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if(!guardSubmission(e.currentTarget)) return;

        // Get form values
        let name = document.getElementById('name').value.trim();
        const phone = document.getElementById('phone').value.trim();
        const email = document.getElementById('email').value || 'غير متوفر';
        const message = document.getElementById('message').value.trim();

        // Validation for name (must be at least three words)
        const nameParts = name.split(/\s+/).filter(part => part.length > 0); // Split by whitespace and remove empty parts
        if (nameParts.length < 3) {
          alert('يرجى إدخال الاسم ثلاثيًا على الأقل.');
          return;
        }

        // Validation for phone number (must not exceed 11 digits)
        const phoneDigits = phone.replace(/\D/g, ''); // Remove non-digits
        if (!/^01[0125]\d{8}$/.test(phoneDigits) || phoneDigits !== phone) {
          alert('يرجى إدخال رقم هاتف محمول مصري صحيح من 11 رقمًا.');
          return;
        }

        if (name.length > 120 || !message || message.length > 4000) { alert('يرجى التحقق من طول الاسم والنص.'); return; }
        const submitButton = e.currentTarget.querySelector('button[type="submit"]');
        if (submitButton.disabled) return;
        submitButton.disabled = true;
        try {
          await saveRecord("messages", {
            name,
            phone,
            email,
            message
          });

          noteSubmission(contactForm);
          // Show success message
          alert('تم إرسال الرسالة إلى قاعدة البيانات بنجاح! سيتم توجيهك إلى واتساب الآن للتواصل المباشر.');

          // Generate WhatsApp link and redirect
          const whatsappNumber = window.PORTFOLIO_CONTENT?.settings?.whatsapp || "201027888008"; // استبدل هذا برقمك
          const whatsappMessage = `مستخدم جديد:\nالاسم: ${name}\nرقم الهاتف: ${phone}\nالبريد الإلكتروني: ${email}\nالرسالة: ${message}`;
          const encodedMessage = encodeURIComponent(whatsappMessage);
          const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

          // Redirect to WhatsApp
          window.location.href = whatsappUrl;

          // Reset the form
          contactForm.reset();
        } catch (error) {
          // Show error message
          alert(error.message === 'INVALID_NAME_KEY' ? 'يرجى كتابة الاسم دون الرموز الخاصة مثل النقطة أو الشرطة المائلة.' : 'تعذر تأكيد إرسال الرسالة. يرجى المحاولة مرة أخرى بعد التحقق من الاتصال.');
          console.error('Error saving to Firebase:', error);
        } finally {
          submitButton.disabled = false;
        }
      });
    }



    // تعطيل الزر الأيمن


// تعطيل اختصارات F12 و Ctrl+Shift+I و Ctrl+Shift+J و Ctrl+U

