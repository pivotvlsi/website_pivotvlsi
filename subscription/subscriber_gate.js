// subscriber_gate.js
// सर्वचराणि कार्याणि च संस्कृतशब्देषु देवनागरीलिप्याम् (All variables and functions in Sanskrit Devanagari)

(function () {
    const पृष्ठभूमि_आधारः = 'https://pasupathi-vlsi-60087793496.development.catalystserverless.in/server/email_otp';
    const वर्तमान_लिपिः = document.currentScript;
    const मुख्य_सङ्केतः = (वर्तमान_लिपिः && वर्तमान_लिपिः.getAttribute('data-content-id')) || 'मुख्यपात्रम्';
    const सदस्यता_मार्गः = (वर्तमान_लिपिः && वर्तमान_लिपिः.getAttribute('data-redirect')) || '../subscription/subscription.html';

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', द्वार_निर्माणम्);
    } else {
        द्वार_निर्माणम्();
    }

    function द्वार_निर्माणम्() {
        const मुख्य_तत्त्वम् = document.getElementById(मुख्य_सङ्केतः);
        if (!मुख्य_तत्त्वम्) return;
        मुख्य_तत्त्वम्.style.display = 'none';

        const शैली = document.createElement('style');
        शैली.textContent = `
            #सदस्य-द्वार-पात्रम् {
                min-height: calc(100vh - 220px);
                margin-top: 70px;
                padding: 40px 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .द्वार-पत्रम् {
                background: rgba(17, 24, 39, 0.88);
                border: 1px solid rgba(99, 102, 241, 0.35);
                border-radius: 16px;
                padding: 34px 28px;
                max-width: 480px;
                width: 100%;
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
                text-align: center;
                color: #f8fafc;
                font-family: 'Outfit', sans-serif;
            }
            .द्वार-पत्रम् h2 { font-size: 1.6rem; margin-bottom: 8px; color: #fff; }
            .द्वार-पत्रम् p { color: #94a3b8; font-size: 0.95rem; margin-bottom: 20px; line-height: 1.5; }
            .द्वार-प्रपत्रम् { display: flex; gap: 10px; flex-wrap: wrap; }
            .द्वार-निवेशः {
                flex: 1; min-width: 210px; padding: 12px 14px; border-radius: 10px;
                border: 1px solid rgba(99, 102, 241, 0.4); background: rgba(3, 7, 18, 0.85);
                color: #fff; font-size: 0.95rem; outline: none;
            }
            .द्वार-निवेशः:focus { border-color: #38bdf8; }
            .द्वार-कुञ्जिका {
                padding: 12px 20px; border-radius: 10px; border: none; cursor: pointer;
                background: linear-gradient(135deg, #6366f1, #06b6d4); color: #fff;
                font-weight: 600; font-size: 0.95rem;
            }
            .द्वार-कुञ्जिका:disabled { opacity: 0.6; cursor: not-allowed; }
            #द्वार-सन्देशः { margin-top: 14px; font-size: 0.9rem; min-height: 20px; color: #cbd5e1; }
            #सदस्य-परिचय-पट्टिका {
                max-width: 1100px; margin: 70px auto 0; padding: 14px 20px;
                background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.35);
                border-radius: 12px; color: #e2e8f0; display: flex; flex-wrap: wrap;
                justify-content: space-between; align-items: center; gap: 12px;
                font-family: 'Outfit', sans-serif; font-size: 0.92rem;
            }
            #सदस्य-परिचय-पट्टिका strong { color: #34d399; }
        `;
        document.head.appendChild(शैली);

        const द्वारम् = document.createElement('section');
        द्वारम्.id = 'सदस्य-द्वार-पात्रम्';
        द्वारम्.innerHTML = `
            <div class="द्वार-पत्रम्">
                <h2>Subscriber Access Required</h2>
                <p>Enter your subscribed email address to view this page. New here? We'll redirect you to subscribe.</p>
                <form class="द्वार-प्रपत्रम्" id="द्वार-प्रपत्रम्">
                    <input type="email" id="द्वार-विपत्र-निवेशः" class="द्वार-निवेशः" placeholder="you@example.com" autocomplete="email" required>
                    <button type="submit" id="द्वार-सत्यापन-कुञ्जिका" class="द्वार-कुञ्जिका">Verify &amp; Continue</button>
                </form>
                <div id="द्वार-सन्देशः" aria-live="polite"></div>
            </div>
        `;
        मुख्य_तत्त्वम्.parentNode.insertBefore(द्वारम्, मुख्य_तत्त्वम्);

        document.getElementById('द्वार-प्रपत्रम्').addEventListener('submit', async (घटना) => {
            घटना.preventDefault();
            await सदस्यता_परीक्षा(मुख्य_तत्त्वम्, द्वारम्);
        });
    }

    async function सदस्यता_परीक्षा(मुख्य_तत्त्वम्, द्वारम्) {
        const निवेशः = document.getElementById('द्वार-विपत्र-निवेशः');
        const कुञ्जिका = document.getElementById('द्वार-सत्यापन-कुञ्जिका');
        const सन्देशः = document.getElementById('द्वार-सन्देशः');
        const विपत्रम् = String((निवेशः && निवेशः.value) || '').trim().toLowerCase();

        if (!विपत्रम् || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(विपत्रम्)) {
            सन्देशः.style.color = '#f87171';
            सन्देशः.textContent = 'Please enter a valid email address.';
            return;
        }

        कुञ्जिका.disabled = true;
        कुञ्जिका.textContent = 'Checking...';
        सन्देशः.style.color = '#cbd5e1';
        सन्देशः.textContent = 'Verifying your subscription...';

        try {
            const प्रत्युत्तरम् = await fetch(`${पृष्ठभूमि_आधारः}/check-subscription`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: विपत्रम् })
            });
            const दत्तांशः = await प्रत्युत्तरम्.json();

            if (!प्रत्युत्तरम्.ok || !दत्तांशः.success) {
                सन्देशः.style.color = '#f87171';
                सन्देशः.textContent = दत्तांशः.error || 'Unable to verify right now. Please try again.';
                return;
            }

            if (दत्तांशः.subscribed) {
                try {
                    localStorage.setItem('pivotvlsi_verified_email', दत्तांशः.email || विपत्रम्);
                    if (दत्तांशः.name) localStorage.setItem('pivotvlsi_verified_name', दत्तांशः.name);
                } catch (_) {}
                द्वारम्.remove();
                const पट्टिका = document.createElement('div');
                पट्टिका.id = 'सदस्य-परिचय-पट्टिका';
                const नाम_प्रदर्शनम् = दत्तांशः.name ? `<span><strong>Name:</strong> ${दत्तांशः.name}</span>` : '';
                const तिथिः = दत्तांशः.subscribed_at ? `<span><strong>Subscribed:</strong> ${new Date(दत्तांशः.subscribed_at).toLocaleDateString()}</span>` : '';
                पट्टिका.innerHTML = `
                    <div><strong>&#10003; Verified Subscriber</strong></div>
                    ${नाम_प्रदर्शनम्}
                    <span><strong>Email:</strong> ${दत्तांशः.email}</span>
                    ${तिथिः}
                `;
                मुख्य_तत्त्वम्.parentNode.insertBefore(पट्टिका, मुख्य_तत्त्वम्);
                मुख्य_तत्त्वम्.style.display = '';
            } else {
                सन्देशः.style.color = '#fbbf24';
                सन्देशः.textContent = 'Email not found in our subscription list. Redirecting to Subscription page...';
                setTimeout(() => {
                    window.location.href = सदस्यता_मार्गः;
                }, 1400);
            }
        } catch (दोषः) {
            सन्देशः.style.color = '#f87171';
            सन्देशः.textContent = 'Network error. Please try again.';
        } finally {
            कुञ्जिका.disabled = false;
            कुञ्जिका.textContent = 'Verify & Continue';
        }
    }
})();
