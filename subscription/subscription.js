// subscription.js
// सर्वचराणि कार्याणि च संस्कृतशब्देषु देवनागरीलिप्याम् (All variables and functions in Sanskrit Devanagari)

const पृष्ठभूमि_आधारः = 'https://pasupathi-vlsi-60087793496.development.catalystserverless.in/server/email_otp';
let वर्तमान_विपत्रम् = '';
let वर्तमान_नाम = '';
let वर्तमान_विधिः = 'subscribe';
let पुनःप्रेषण_अन्तरालम् = null;
let समाप्ति_अन्तरालम् = null;

function विधि_परिवर्तनम्(नवीन_विधिः) {
    वर्तमान_विधिः = (नवीन_विधिः === 'unsubscribe') ? 'unsubscribe' : 'subscribe';
    const विसदस्यता = (वर्तमान_विधिः === 'unsubscribe');

    document.getElementById('सदस्यता-विधि-कुञ्जिका').classList.toggle('सक्रिय-विधिः', !विसदस्यता);
    document.getElementById('विसदस्यता-विधि-कुञ्जिका').classList.toggle('सक्रिय-विधिः', विसदस्यता);
    document.getElementById('सदस्यता-विधि-कुञ्जिका').setAttribute('aria-selected', String(!विसदस्यता));
    document.getElementById('विसदस्यता-विधि-कुञ्जिका').setAttribute('aria-selected', String(विसदस्यता));

    const नाम_क्षेत्रम् = document.getElementById('नाम-क्षेत्रम्');
    if (नाम_क्षेत्रम्) नाम_क्षेत्रम्.classList.toggle('गोपितम्', विसदस्यता);

    document.getElementById('मुख्य-शीर्षकम्').textContent = विसदस्यता ? 'Unsubscribe from Updates' : 'Stay in the Loop';
    document.getElementById('मुख्य-उपशीर्षकम्').textContent = विसदस्यता
        ? 'Enter your subscribed email and verify via 6-digit OTP to opt out of PIVOT VLSI updates.'
        : 'Get notified about new interactive codelabs, FPGA & 8085 tools, and live VLSI workshops.';
    document.getElementById('सोपान-३-नाम').textContent = विसदस्यता ? 'Unsubscribed' : 'Subscribed!';
    document.getElementById('ओटीपी-सत्यापन-कुञ्जिका').textContent = विसदस्यता ? 'Verify & Unsubscribe' : 'Verify & Subscribe';

    document.getElementById('चरण-सफलता').classList.add('गोपितम्');
    विपत्र_परिवर्तनम्();
}

document.addEventListener('DOMContentLoaded', () => {
    ओटीपी_पेटिका_व्यवस्थापनम्();
    सोपान_अद्यतनम्(1);
});

function सन्देश_प्रदर्शनम्(सन्देशः, वर्गः = '') {
    const पात्रम् = document.getElementById('चयन-सन्देशः');
    if (!पात्रम्) return;
    पात्रम्.className = 'स्थिति-सन्देशः' + (वर्गः ? ' ' + वर्गः : '');
    पात्रम्.textContent = सन्देशः;
}

function सोपान_अद्यतनम्(चरणम्) {
    const पद१ = document.getElementById('सोपान-१');
    const पद२ = document.getElementById('सोपान-२');
    const पद३ = document.getElementById('सोपान-३');
    const रेखा१ = document.getElementById('सोपान-रेखा-१');
    const रेखा२ = document.getElementById('सोपान-रेखा-२');

    [पद१, पद२, पद३].forEach(प => वर्ग_स्वच्छीकरणम्(प));
    रेखा१.classList.remove('पूर्ण-रेखा');
    रेखा२.classList.remove('पूर्ण-रेखा');

    if (चरणम् === 1) {
        पद१.classList.add('सक्रिय-सोपानम्');
    } else if (चरणम् === 2) {
        पद१.classList.add('पूर्ण-सोपानम्');
        रेखा१.classList.add('पूर्ण-रेखा');
        पद२.classList.add('सक्रिय-सोपानम्');
    } else if (चरणम् === 3) {
        पद१.classList.add('पूर्ण-सोपानम्');
        पद२.classList.add('पूर्ण-सोपानम्');
        पद३.classList.add('पूर्ण-सोपानम्');
        रेखा१.classList.add('पूर्ण-रेखा');
        रेखा२.classList.add('पूर्ण-रेखा');
    }
}

function वर्ग_स्वच्छीकरणम्(तत्त्वम्) {
    if (!तत्त्वम्) return;
    तत्त्वम्.classList.remove('सक्रिय-सोपानम्', 'पूर्ण-सोपानम्');
}

function ओटीपी_पेटिका_व्यवस्थापनम्() {
    const पेटिकाः = Array.from(document.querySelectorAll('.ओटीपी-अङ्कः'));
    पेटिकाः.forEach((पेटिका, सूचकः) => {
        पेटिका.addEventListener('input', (घटना) => {
            const अङ्कः = घटना.target.value.replace(/\D/g, '').slice(-1);
            घटना.target.value = अङ्कः;
            if (अङ्कः && सूचकः < पेटिकाः.length - 1) {
                पेटिकाः[सूचकः + 1].focus();
            }
        });

        पेटिका.addEventListener('keydown', (घटना) => {
            if (घटना.key === 'Backspace' && !घटना.target.value && सूचकः > 0) {
                पेटिकाः[सूचकः - 1].focus();
            } else if (घटना.key === 'Enter') {
                ओटीपी_सत्यापनम्();
            }
        });

        पेटिका.addEventListener('paste', (घटना) => {
            घटना.preventDefault();
            const पाठः = (घटना.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
            पाठः.split('').forEach((अक्षरम्, i) => {
                if (पेटिकाः[i]) पेटिकाः[i].value = अक्षरम्;
            });
            const अग्रिमः = Math.min(पाठः.length, पेटिकाः.length - 1);
            if (पेटिकाः[अग्रिमः]) पेटिकाः[अग्रिमः].focus();
        });
    });
}

function ओटीपी_सङ्ग्रहणम्() {
    return Array.from(document.querySelectorAll('.ओटीपी-अङ्कः')).map(प => प.value.trim()).join('');
}

function ओटीपी_स्वच्छीकरणम्() {
    document.querySelectorAll('.ओटीपी-अङ्कः').forEach(प => { प.value = ''; });
}

function कालगणक_विरामः() {
    if (पुनःप्रेषण_अन्तरालम्) { clearInterval(पुनःप्रेषण_अन्तरालम्); पुनःप्रेषण_अन्तरालम् = null; }
    if (समाप्ति_अन्तरालम्) { clearInterval(समाप्ति_अन्तरालम्); समाप्ति_अन्तरालम् = null; }
}

function कालगणक_आरम्भः() {
    कालगणक_विरामः();
    let पुनःप्रेषण_सेकण्ड् = 60;
    let समाप्ति_सेकण्ड् = 600;

    const पुनः_कुञ्जिका = document.getElementById('पुनःप्रेषण-कुञ्जिका');
    const समाप्ति_तत्त्वम् = document.getElementById('समाप्ति-गणकः');

    पुनः_कुञ्जिका.disabled = true;
    पुनः_कुञ्जिका.textContent = `Resend OTP (${पुनःप्रेषण_सेकण्ड्}s)`;
    पुनःप्रेषण_अन्तरालम् = setInterval(() => {
        पुनःप्रेषण_सेकण्ड् -= 1;
        if (पुनःप्रेषण_सेकण्ड् <= 0) {
            clearInterval(पुनःप्रेषण_अन्तरालम्);
            पुनःप्रेषण_अन्तरालम् = null;
            पुनः_कुञ्जिका.disabled = false;
            पुनः_कुञ्जिका.textContent = 'Resend OTP';
        } else {
            पुनः_कुञ्जिका.textContent = `Resend OTP (${पुनःप्रेषण_सेकण्ड्}s)`;
        }
    }, 1000);

    समाप्ति_तत्त्वम्.innerHTML = 'OTP expires in <strong>10:00</strong>';
    समाप्ति_अन्तरालम् = setInterval(() => {
        समाप्ति_सेकण्ड् -= 1;
        if (समाप्ति_सेकण्ड् <= 0) {
            clearInterval(समाप्ति_अन्तरालम्);
            समाप्ति_अन्तरालम् = null;
            समाप्ति_तत्त्वम्.innerHTML = '<strong style="color:#f87171;">OTP expired</strong>';
            सन्देश_प्रदर्शनम्('Your OTP has expired. Please click Resend OTP.', 'स्थिति-दोषः');
        } else {
            const मि = String(Math.floor(समाप्ति_सेकण्ड् / 60)).padStart(2, '0');
            const से = String(समाप्ति_सेकण्ड् % 60).padStart(2, '0');
            समाप्ति_तत्त्वम्.innerHTML = `OTP expires in <strong>${मि}:${से}</strong>`;
        }
    }, 1000);
}

function विपत्र_परिवर्तनम्() {
    कालगणक_विरामः();
    ओटीपी_स्वच्छीकरणम्();
    document.getElementById('चरण-सत्यापनम्').classList.add('गोपितम्');
    document.getElementById('चरण-विपत्रम्').classList.remove('गोपितम्');
    सोपान_अद्यतनम्(1);
    सन्देश_प्रदर्शनम्('');
    document.getElementById('विपत्र-निवेशः').focus();
}

async function ओटीपी_प्रेषणम्(पुनःप्रेषणम् = false) {
    const विपत्र_तत्त्वम् = document.getElementById('विपत्र-निवेशः');
    const नाम_तत्त्वम् = document.getElementById('नाम-निवेशः');
    const विपत्रम् = पुनःप्रेषणम् ? वर्तमान_विपत्रम् : String((विपत्र_तत्त्वम् && विपत्र_तत्त्वम्.value) || '').trim().toLowerCase();
    const नाम = पुनःप्रेषणम् ? वर्तमान_नाम : String((नाम_तत्त्वम् && नाम_तत्त्वम्.value) || '').trim();

    if (वर्तमान_विधिः === 'subscribe' && !नाम) {
        सन्देश_प्रदर्शनम्('Please enter your full name.', 'स्थिति-दोषः');
        if (नाम_तत्त्वम्) नाम_तत्त्वम्.focus();
        return;
    }

    if (!विपत्रम् || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(विपत्रम्)) {
        सन्देश_प्रदर्शनम्('Please enter a valid email address.', 'स्थिति-दोषः');
        return;
    }

    const कुञ्जिका = पुनःप्रेषणम् ? document.getElementById('पुनःप्रेषण-कुञ्जिका') : document.getElementById('ओटीपी-प्रेषण-कुञ्जिका');
    कुञ्जिका.disabled = true;
    if (!पुनःप्रेषणम्) कुञ्जिका.textContent = 'Sending...';
    सन्देश_प्रदर्शनम्('Sending 6-digit OTP to your email...');

    try {
        const मार्गः = (वर्तमान_विधिः === 'unsubscribe') ? '/unsubscribe/send-otp' : '/send-otp';
        const प्रत्युत्तरम् = await fetch(`${पृष्ठभूमि_आधारः}${मार्गः}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: नाम, email: विपत्रम् })
        });
        const दत्तांशः = await प्रत्युत्तरम्.json();

        if (!प्रत्युत्तरम्.ok || !दत्तांशः.success) {
            सन्देश_प्रदर्शनम्(दत्तांशः.error || 'Failed to send OTP.', 'स्थिति-दोषः');
            कुञ्जिका.disabled = false;
            if (!पुनःप्रेषणम्) कुञ्जिका.textContent = 'Send OTP';
            return;
        }

        वर्तमान_विपत्रम् = विपत्रम्;
        वर्तमान_नाम = नाम;
        document.getElementById('प्रदर्शित-विपत्रम्').textContent = विपत्रम्;
        document.getElementById('चरण-विपत्रम्').classList.add('गोपितम्');
        document.getElementById('चरण-सत्यापनम्').classList.remove('गोपितम्');
        ओटीपी_स्वच्छीकरणम्();
        सोपान_अद्यतनम्(2);
        कालगणक_आरम्भः();
        सन्देश_प्रदर्शनम्(दत्तांशः.message || 'OTP sent! Check your inbox.', 'स्थिति-सफलम्');
        const प्रथम_पेटिका = document.querySelector('.ओटीपी-अङ्कः');
        if (प्रथम_पेटिका) प्रथम_पेटिका.focus();
    } catch (दोषः) {
        सन्देश_प्रदर्शनम्('Network error while sending OTP. Please try again.', 'स्थिति-दोषः');
        कुञ्जिका.disabled = false;
    } finally {
        if (!पुनःप्रेषणम्) {
            कुञ्जिका.disabled = false;
            कुञ्जिका.textContent = 'Send OTP';
        }
    }
}

async function ओटीपी_सत्यापनम्() {
    const ओटीपी = ओटीपी_सङ्ग्रहणम्();
    const कुञ्जिका = document.getElementById('ओटीपी-सत्यापन-कुञ्जिका');

    if (!/^\d{6}$/.test(ओटीपी)) {
        सन्देश_प्रदर्शनम्('Please enter all 6 digits of your OTP.', 'स्थिति-दोषः');
        return;
    }

    कुञ्जिका.disabled = true;
    कुञ्जिका.textContent = 'Verifying...';
    सन्देश_प्रदर्शनम्('Verifying OTP...');

    try {
        const विसदस्यता = (वर्तमान_विधिः === 'unsubscribe');
        const मार्गः = विसदस्यता ? '/unsubscribe/verify-otp' : '/verify-otp';
        const प्रत्युत्तरम् = await fetch(`${पृष्ठभूमि_आधारः}${मार्गः}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: वर्तमान_नाम, email: वर्तमान_विपत्रम्, otp: ओटीपी })
        });
        const दत्तांशः = await प्रत्युत्तरम्.json();

        if (!प्रत्युत्तरम्.ok || !दत्तांशः.success) {
            सन्देश_प्रदर्शनम्(दत्तांशः.error || 'OTP verification failed.', 'स्थिति-दोषः');
            return;
        }

        कालगणक_विरामः();
        document.getElementById('चरण-सत्यापनम्').classList.add('गोपितम्');
        document.getElementById('चरण-सफलता').classList.remove('गोपितम्');
        document.getElementById('सफलता-शीर्षकम्').textContent = विसदस्यता ? "You're Unsubscribed" : "You're Subscribed!";
        document.getElementById('सफलता-विवरणम्').textContent = विसदस्यता
            ? `${वर्तमान_विपत्रम्} has been removed from PIVOT VLSI updates.`
            : `${वर्तमान_विपत्रम्} has been verified and subscribed to PIVOT VLSI updates.`;
        सोपान_अद्यतनम्(3);
        सन्देश_प्रदर्शनम्('');
    } catch (दोषः) {
        सन्देश_प्रदर्शनम्('Network error during verification. Please try again.', 'स्थिति-दोषः');
    } finally {
        कुञ्जिका.disabled = false;
        कुञ्जिका.textContent = (वर्तमान_विधिः === 'unsubscribe') ? 'Verify & Unsubscribe' : 'Verify & Subscribe';
    }
}
