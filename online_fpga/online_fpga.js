/**
 * PivotVLSI Online FPGA Platform - Interactive Frontend Controller
 * Connects User UI with Parallax P2-A (Inbound), P2-B (Outbound), and RISC-V TTY
 * Refactored as per AGENTS.md:
 * All variables, function names, class names, and id names in Sanskrit in Devanagari script.
 */

// Application State (अनुप्रयोगस्थितिः)
const स्थितिः = {
  वर्तमानविधिः: 'प्रारम्भिक',
  कुञ्चिकासङ्ख्या: 16,
  प्रदीपसङ्ख्या: 16,
  कुञ्चिकाः: new Array(16).fill(0),
  नुत्तकाः: [0, 0, 0, 0],
  प्रदीपाः: new Array(16).fill(0),
  सप्तखण्डमानम्: 0,
  दत्तपथमानम्: 0x00000000,
  फलदत्तपथमानम्: 0x00000000,
  दत्तसज्जता: true,
  अन्तर्भङ्गः: false,
  घटिकामानम्: 10000000, // 10 MHz
  तरङ्गविरामः: false,
  कालविभागः: 5,
  सत्रावशिष्टकालांशाः: 2672,
  प्रतिदर्शदरः: 2.0,
  लोडकृतद्व्यंशसञ्चिका: 'starter_counter_demo.bit',
  लोडकृतद्व्यंशपरिमाणम्: '64.2 KB',
  पैरलेक्सदत्तांशसञ्चिका: null,
  पैरलेक्सशब्दाः: [],
  पैरलेक्सफलितशब्दाः: [],
  पैरलेक्सप्रक्षेपसक्रियम्: false,
  पिनमात्रिकाः: [] // Array of { पिनः: 0..15, अभिधानम्: 'A', भूमिका: 'कुञ्चिका' | 'प्रदीपः' | 'निष्क्रियम्' }
};

// Waveform channels buffer for real-time oscilloscope
const तरङ्गवाहिकाः = [
  { नाम: 'CLK_P35', वर्णः: '#fbbf24', इतिहासः: [] },
  { नाम: 'WR_EN_P33', वर्णः: '#38bdf8', इतिहासः: [] },
  { नाम: 'D0_P0', वर्णः: '#34d399', इतिहासः: [] },
  { नाम: 'D1_P1', वर्णः: '#a855f7', इतिहासः: [] },
  { नाम: 'DATA_RDY_P32', वर्णः: '#f43f5e', इतिहासः: [] },
  { नाम: 'LED0_P35', वर्णः: '#4ade80', इतिहासः: [] },
];
const अधिकतमप्रतिदर्शाः = 450;

document.addEventListener('DOMContentLoaded', () => {
  पिनमात्रिकाप्रारम्भः();
  विधिप्रारम्भः();
  कुञ्चिकारम्भः();
  नुत्तकारम्भः();
  प्रदीपारम्भः();
  घटिकानियन्त्रणारम्भः();
  संस्कारकारम्भः();
  दत्तपथनियन्त्रणारम्भः();
  पैरलेक्ससञ्चिकानियन्त्रणारम्भः();
  प्रान्तस्थानारम्भः();
  तरङ्गारम्भः();
  सत्रसमयमापकारम्भः();
  अनुकल्पनचक्रारम्भः();
});

/* ==========================================================================
   0. UI Mode Switcher (Beginner vs Expert UI)
   ========================================================================== */
function विधिप्रारम्भः() {
  const प्रारम्भिकनुत्तकम् = document.getElementById('नुत्तकप्रारम्भिकविधिः');
  const विशेषज्ञनुत्तकम् = document.getElementById('नुत्तकविशेषज्ञविधिः');

  if (प्रारम्भिकनुत्तकम्) {
    प्रारम्भिकनुत्तकम्.addEventListener('click', () => विधिपरिवर्तनम्('प्रारम्भिक'));
  }
  if (विशेषज्ञनुत्तकम्) {
    विशेषज्ञनुत्तकम्.addEventListener('click', () => विधिपरिवर्तनम्('विशेषज्ञ'));
  }

  // URL query parameter check
  const प्राचलाः = new URLSearchParams(window.location.search);
  const विधिप्राचलः = प्राचलाः.get('mode') || प्राचलाः.get('विधि');
  if (विधिप्राचलः === 'expert' || विधिप्राचलः === 'विशेषज्ञ') {
    विधिपरिवर्तनम्('विशेषज्ञ');
  } else {
    विधिपरिवर्तनम्('प्रारम्भिक');
  }
}

function विधिपरिवर्तनम्(विधिः) {
  स्थितिः.वर्तमानविधिः = विधिः;
  const प्रारम्भिककर्मपीठम् = document.getElementById('प्रारम्भिककर्मपीठम्');
  const विशेषज्ञकर्मपीठम् = document.getElementById('विशेषज्ञकर्मपीठम्');
  const प्रारम्भिकनुत्तकम् = document.getElementById('नुत्तकप्रारम्भिकविधिः');
  const विशेषज्ञनुत्तकम् = document.getElementById('नुत्तकविशेषज्ञविधिः');

  if (विधिः === 'विशेषज्ञ') {
    if (प्रारम्भिककर्मपीठम्) प्रारम्भिककर्मपीठम्.style.display = 'none';
    if (विशेषज्ञकर्मपीठम्) विशेषज्ञकर्मपीठम्.style.display = 'grid';
    if (प्रारम्भिकनुत्तकम्) प्रारम्भिकनुत्तकम्.classList.remove('सक्रियविधिः');
    if (विशेषज्ञनुत्तकम्) विशेषज्ञनुत्तकम्.classList.add('सक्रियविधिः');
    प्रान्तस्थानाभिलेखवर्धनम्('[UI Mode] Switched to Expert Mode (Parallax Direct File Ingest & Value Extraction)');
  } else {
    if (प्रारम्भिककर्मपीठम्) प्रारम्भिककर्मपीठम्.style.display = 'grid';
    if (विशेषज्ञकर्मपीठम्) विशेषज्ञकर्मपीठम्.style.display = 'none';
    if (प्रारम्भिकनुत्तकम्) प्रारम्भिकनुत्तकम्.classList.add('सक्रियविधिः');
    if (विशेषज्ञनुत्तकम्) विशेषज्ञनुत्तकम्.classList.remove('सक्रियविधिः');
    सुलभसूचनानवीकरणम्();
    प्रान्तस्थानाभिलेखवर्धनम्('[UI Mode] Switched to Beginner Mode (Switches & LEDs Focused)');
  }
}

function सुलभसूचनानवीकरणम्() {
  const कुञ्चिकामानतत्त्वम् = document.getElementById('सुलभकुञ्चिकामानम्');
  const नुत्तकमानतत्त्वम् = document.getElementById('सुलभनुत्तकमानम्');
  const प्रदीपमानतत्त्वम् = document.getElementById('सुलभप्रदीपमानम्');
  const दशमानमानतत्त्वम् = document.getElementById('सुलभदशमानमानम्');

  if (कुञ्चिकामानतत्त्वम्) {
    let षोडशसङ्ख्या = 0;
    for (let अनुक्रमः = 0; अनुक्रमः < स्थितिः.कुञ्चिकासङ्ख्या; अनुक्रमः++) {
      if (स्थितिः.कुञ्चिकाः[अनुक्रमः]) षोडशसङ्ख्या |= (1 << अनुक्रमः);
    }
    कुञ्चिकामानतत्त्वम्.textContent = '0x' + (षोडशसङ्ख्या >>> 0).toString(16).toUpperCase().padStart(4, '0');
  }

  if (नुत्तकमानतत्त्वम्) {
    const सक्रियकुञ्चिका = स्थितिः.नुत्तकाः.findIndex(मूल्यम् => मूल्यम् === 1);
    if (सक्रियकुञ्चिका !== -1) {
      नुत्तकमानतत्त्वम्.textContent = `BTN${सक्रियकुञ्चिका} Active HIGH`;
      नुत्तकमानतत्त्वम्.style.color = '#f43f5e';
    } else {
      नुत्तकमानतत्त्वम्.textContent = '0000 (All Low)';
      नुत्तकमानतत्त्वम्.style.color = '';
    }
  }

  if (प्रदीपमानतत्त्वम्) {
    let षोडशसङ्ख्या = 0;
    for (let अनुक्रमः = 0; अनुक्रमः < स्थितिः.प्रदीपसङ्ख्या; अनुक्रमः++) {
      if (स्थितिः.प्रदीपाः[अनुक्रमः]) षोडशसङ्ख्या |= (1 << अनुक्रमः);
    }
    प्रदीपमानतत्त्वम्.textContent = '0x' + (षोडशसङ्ख्या >>> 0).toString(16).toUpperCase().padStart(4, '0');
  }

  if (दशमानमानतत्त्वम्) {
    दशमानमानतत्त्वम्.textContent = स्थितिः.सप्तखण्डमानम्.toString().padStart(4, '0');
  }
}

/* ==========================================================================
   0.1. Complete 106-Pin FPGA GPIO Matrix & JSON Import/Export (पिनमात्रिकाप्रणाली)
   All 106 pins default to Input (Switch). Beginner can toggle to Output (LED).
   ========================================================================== */
function सर्वपिनविन्यासनिर्माणम्() {
  const विन्यासः = [];

  // Helper to add pin with default role = 'निवेशः' (Input / Switch)
  const योजय = (पिनसंख्या, अभिधानम्, फलकविवरणम्, व्याख्या) => {
    विन्यासः.push({
      पिनक्रमाङ्कः: पिनसंख्या,
      अभिधानम्: अभिधानम्,
      भूमिका: 'निवेशः', // DEFAULT IS INPUT (Switch)
      फलकविवरणम्: फलकविवरणम्,
      व्याख्या: व्याख्या
    });
  };

  // Header P1: Pins 1..20
  for (let अनुक्रमः = 0; अनुक्रमः < 16; अनुक्रमः++) {
    योजय(अनुक्रमः, `D${अनुक्रमः}`, `Header P1.${अनुक्रमः + 1} (P2-A P${अनुक्रमः})`, 'Data Bus Lower Bit');
  }
  योजय(16, 'WR_CLK', 'Header P1.17 (P2-A P32)', 'Write Clock');
  योजय(17, 'WR_EN', 'Header P1.18 (P2-A P33)', 'Write Enable');
  योजय(18, 'RST_N', 'Header P1.19 (P2-A P34)', 'Hardware Reset');
  योजय(19, 'SYS_CLK', 'Header P1.20 (P2-A P35)', 'System Clock');

  // Header P2: Pins 1..20
  for (let अनुक्रमः = 0; अनुक्रमः < 16; अनुक्रमः++) {
    योजय(20 + अनुक्रमः, `D${16 + अनुक्रमः}`, `Header P2.${अनुक्रमः + 1} (P2-A P${16 + अनुक्रमः})`, 'Data Bus Upper Bit');
  }
  for (let अनुक्रमः = 0; अनुक्रमः < 4; अनुक्रमः++) {
    योजय(36 + अनुक्रमः, `AUX${अनुक्रमः}`, `Header P2.${17 + अनुक्रमः} (P2-A P${56 + अनुक्रमः})`, 'Auxiliary Ingest Pin');
  }

  // Header P3: Pins 1..20
  for (let अनुक्रमः = 0; अनुक्रमः < 16; अनुक्रमः++) {
    योजय(40 + अनुक्रमः, `SW${अनुक्रमः}`, `Header P3.${अनुक्रमः + 1} (P2-A P${36 + अनुक्रमः})`, 'Slide Switch Line');
  }
  for (let अनुक्रमः = 0; अनुक्रमः < 4; अनुक्रमः++) {
    योजय(56 + अनुक्रमः, `BTN${अनुक्रमः}`, `Header P3.${17 + अनुक्रमः} (P2-A P${52 + अनुक्रमः})`, 'Pushbutton Line');
  }

  // Header P4: Pins 1..32
  for (let अनुक्रमः = 0; अनुक्रमः < 32; अनुक्रमः++) {
    योजय(60 + अनुक्रमः, `Q${अनुक्रमः}`, `Header P4.${अनुक्रमः + 1} (P2-B P${अनुक्रमः})`, 'Result Data Line');
  }

  // Header P5: Pins 1..22
  योजय(92, 'DATA_RDY', 'Header P5.1 (P2-B P32)', 'Data Ready Flag');
  योजय(93, 'RD_CLK', 'Header P5.2 (P2-B P33)', 'Read Strobe Clock');
  योजय(94, 'IRQ_DISK', 'Header P5.3 (P2-B P34)', 'VirtIO Disk IRQ');

  for (let अनुक्रमः = 0; अनुक्रमः < 16; अनुक्रमः++) {
    योजय(95 + अनुक्रमः, `LED${अनुक्रमः}`, `Header P5.${4 + अनुक्रमः} (P2-B P${35 + अनुक्रमः})`, 'Status Indicator Pin');
  }

  योजय(111, 'UART_TX', 'Header P5.21 (P2-B P51)', 'Console UART TX');
  योजय(112, 'UART_RX', 'Header P5.22 (P2-B P52)', 'Console UART RX');

  return विन्यासः;
}

function पिनमात्रिकाप्रारम्भः() {
  स्थितिः.पिनमात्रिकाः = सर्वपिनविन्यासनिर्माणम्();

  // Starter Demo Bitstream Preset (8 SW + 8 LED)
  const प्राक्८८ = document.getElementById('नुत्तकप्राक्कल्पना८८');
  if (प्राक्८८) प्राक्८८.addEventListener('click', () => पिनप्राक्कल्पनाप्रवर्तनम्(8, 8));

  // JSON Import / Export Handlers
  const निर्यातनिकेतनम् = document.getElementById('नुत्तकपिननिर्यातम्');
  if (निर्यातनिकेतनम्) निर्यातनिकेतनम्.addEventListener('click', पिनमात्रिकानिर्यातम्);

  const आयातनिकेतनम् = document.getElementById('नुत्तकपिनआयातम्');
  const सञ्चिकानिवेशः = document.getElementById('पिनमात्रिकानिर्गमनिवेशः');
  if (आयातनिकेतनम् && सञ्चिकानिवेशः) {
    आयातनिकेतनम्.addEventListener('click', () => सञ्चिकानिवेशः.click());
    सञ्चिकानिवेशः.addEventListener('change', (घटना) => {
      const सञ्चिका = घटना.target.files[0];
      if (सञ्चिका) {
        पिनमात्रिकाआयातम्(सञ्चिका);
        घटना.target.value = '';
      }
    });
  }

  // LPF (.lpf) Import / Export Handlers
  const एलपीएफनिर्यातनिकेतनम् = document.getElementById('नुत्तकपिनएलपीएफनिर्यातम्');
  if (एलपीएफनिर्यातनिकेतनम्) एलपीएफनिर्यातनिकेतनम्.addEventListener('click', पिनएलपीएफनिर्यातम्);

  const एलपीएफआयातनिकेतनम् = document.getElementById('नुत्तकपिनएलपीएफआयातम्');
  const एलपीएफसञ्चिकानिवेशः = document.getElementById('पिनएलपीएफनिवेशः');
  if (एलपीएफआयातनिकेतनम् && एलपीएफसञ्चिकानिवेशः) {
    एलपीएफआयातनिकेतनम्.addEventListener('click', () => एलपीएफसञ्चिकानिवेशः.click());
    एलपीएफसञ्चिकानिवेशः.addEventListener('change', (घटना) => {
      const सञ्चिका = घटना.target.files[0];
      if (सञ्चिका) {
        पिनएलपीएफआयातम्(सञ्चिका);
        घटना.target.value = '';
      }
    });
  }

  // Live Pin Filter / Search Input
  const शोधकतत्त्वम् = document.getElementById('पिनमात्रिकान्वेषणम्');
  if (शोधकतत्त्वम्) {
    शोधकतत्त्वम्.addEventListener('input', (घटना) => {
      पिनमात्रिकासारिणीचित्रणम्(घटना.target.value.toLowerCase().trim());
    });
  }

  पिनमात्रिकासारिणीचित्रणम्();
  पिनमात्रिकानवीनकरणम्();
}

function पिनमात्रिकासारिणीचित्रणम्(शोधनपाठ्यम् = '') {
  const कलेवरम् = document.getElementById('पिनमात्रिकाकलेवरम्');
  if (!कलेवरम्) return;
  कलेवरम्.innerHTML = '';

  let सक्रियकुञ्चिकासङ्ख्या = 0;
  let सक्रियप्रदीपसङ्ख्या = 0;

  स्थितिः.पिनमात्रिकाः.forEach((पिनविवरणम्, वास्तविकक्रमाङ्कः) => {
    const भूमिका = (पिनविवरणम्.भूमिका === 'निर्गमः' || पिनविवरणम्.भूमिका === 'प्रदीपः') ? 'निर्गमः' : 'निवेशः';
    if (भूमिका === 'निवेशः') सक्रियकुञ्चिकासङ्ख्या++;
    if (भूमिका === 'निर्गमः') सक्रियप्रदीपसङ्ख्या++;

    // Apply Filter if present
    if (शोधनपाठ्यम्) {
      const पाठ्यसङ्ग्रहः = `${पिनविवरणम्.पिनक्रमाङ्कः} ${पिनविवरणम्.अभिधानम्} ${पिनविवरणम्.फलकविवरणम्} ${पिनविवरणम्.व्याख्या} ${भूमिका}`.toLowerCase();
      if (!पाठ्यसङ्ग्रहः.includes(शोधनपाठ्यम्)) return;
    }

    const पङ्क्तिः = document.createElement('tr');
    पङ्क्तिः.innerHTML = `
      <td style="font-weight: 700; color: var(--वर्ण-हरिताभनीलः);">P${पिनविवरणम्.पिनक्रमाङ्कः}</td>
      <td style="color: var(--पाठ्य-मन्दम्); font-size: 0.74rem;" title="${पिनविवरणम्.व्याख्या}">${पिनविवरणम्.फलकविवरणम्}</td>
      <td>
        <input type="text" class="पिननामक्षेत्रम्" id="पिननाम_${वास्तविकक्रमाङ्कः}" value="${पिनविवरणम्.अभिधानम्}" maxlength="14">
      </td>
      <td>
        <select class="पिनभूमिकावरणम्" id="पिनभूमिका_${वास्तविकक्रमाङ्कः}">
          <option value="निवेशः" ${भूमिका === 'निवेशः' ? 'selected' : ''}>Input (Switch)</option>
          <option value="निर्गमः" ${भूमिका === 'निर्गमः' ? 'selected' : ''}>Output (LED)</option>
        </select>
      </td>
    `;
    कलेवरम्.appendChild(पङ्क्तिः);

    const भूमिकावरणतत्त्वम् = पङ्क्तिः.querySelector(`#पिनभूमिका_${वास्तविकक्रमाङ्कः}`);
    if (भूमिकावरणतत्त्वम्) {
      भूमिकावरणतत्त्वम्.addEventListener('change', (घटना) => {
        स्थितिः.पिनमात्रिकाः[वास्तविकक्रमाङ्कः].भूमिका = घटना.target.value;
        पिनमात्रिकानवीनकरणम्();
      });
    }

    const नामक्षेत्रतत्त्वम् = पङ्क्तिः.querySelector(`#पिननाम_${वास्तविकक्रमाङ्कः}`);
    if (नामक्षेत्रतत्त्वम्) {
      नामक्षेत्रतत्त्वम्.addEventListener('input', (घटना) => {
        const नवनाम = घटना.target.value || `P${पिनविवरणम्.पिनक्रमाङ्कः}`;
        स्थितिः.पिनमात्रिकाः[वास्तविकक्रमाङ्कः].अभिधानम् = नवनाम;

        // Instantly sync the right pane textbox without re-rendering or losing focus
        const कुञ्चिकापेटिका = document.getElementById(`कुञ्चिकासंकेतः_${पिनविवरणम्.पिनक्रमाङ्कः}`);
        if (कुञ्चिकापेटिका) कुञ्चिकापेटिका.value = नवनाम;

        const प्रदीपपेटिका = document.getElementById(`प्रदीपसंकेतः_${पिनविवरणम्.पिनक्रमाङ्कः}`);
        if (प्रदीपपेटिका) प्रदीपपेटिका.value = नवनाम;
      });
    }
  });

  const कुञ्चिकापाठ्यम् = document.getElementById('पिनसक्रियकुञ्चिकासङ्ख्या');
  const प्रदीपपाठ्यम् = document.getElementById('पिनसक्रियप्रदीपसङ्ख्या');
  if (कुञ्चिकापाठ्यम्) कुञ्चिकापाठ्यम्.textContent = सक्रियकुञ्चिकासङ्ख्या;
  if (प्रदीपपाठ्यम्) प्रदीपपाठ्यम्.textContent = सक्रियप्रदीपसङ्ख्या;
}

function पिनमात्रिकानवीनकरणम्() {
  const कुञ्चिकापिनगणाः = स्थितिः.पिनमात्रिकाः.filter(प => प.भूमिका === 'निवेशः' || प.भूमिका === 'कुञ्चिका');
  const प्रदीपपिनगणाः = स्थितिः.पिनमात्रिकाः.filter(प => प.भूमिका === 'निर्गमः' || प.भूमिका === 'प्रदीपः');

  स्थितिः.कुञ्चिकासङ्ख्या = कुञ्चिकापिनगणाः.length;
  स्थितिः.प्रदीपसङ्ख्या = प्रदीपपिनगणाः.length;

  const कुञ्चिकापाठ्यम् = document.getElementById('पिनसक्रियकुञ्चिकासङ्ख्या');
  const प्रदीपपाठ्यम् = document.getElementById('पिनसक्रियप्रदीपसङ्ख्या');
  if (कुञ्चिकापाठ्यम्) कुञ्चिकापाठ्यम्.textContent = स्थितिः.कुञ्चिकासङ्ख्या;
  if (प्रदीपपाठ्यम्) प्रदीपपाठ्यम्.textContent = स्थितिः.प्रदीपसङ्ख्या;

  कुञ्चिकापुनश्चित्रणम्();
  प्रदीपपुनश्चित्रणम्();
}

function पिनसर्वनिवेशप्रवर्तनम्() {
  स्थितिः.पिनमात्रिकाः.forEach(प => प.भूमिका = 'निवेशः');
  पिनमात्रिकासारिणीचित्रणम्();
  पिनमात्रिकानवीनकरणम्();
  प्रान्तस्थानाभिलेखवर्धनम्('[GPIO Matrix] All 106 FPGA Pins set as Input (Default)');
}

function पिनप्राक्कल्पनाप्रवर्तनम्(कुञ्चिकासङ्ख्या, प्रदीपसङ्ख्या) {
  // Reset all to Input first
  स्थितिः.पिनमात्रिकाः.forEach(प => प.भूमिका = 'निवेशः');

  // Convert Header P5 LEDs (indices 95..95+प्रदीपसङ्ख्या-1) to Output
  for (let अनुक्रमः = 0; अनुक्रमः < Math.min(16, प्रदीपसङ्ख्या); अनुक्रमः++) {
    const पिनः = स्थितिः.पिनमात्रिकाः[95 + अनुक्रमः];
    if (पिनः) {
      पिनः.भूमिका = 'निर्गमः';
      पिनः.अभिधानम् = `LED${अनुक्रमः}`;
    }
  }

  // Set the first N switches
  for (let अनुक्रमः = 0; अनुक्रमः < Math.min(16, कुञ्चिकासङ्ख्या); अनुक्रमः++) {
    const पिनः = स्थितिः.पिनमात्रिकाः[40 + अनुक्रमः];
    if (पिनः) {
      पिनः.भूमिका = 'निवेशः';
      पिनः.अभिधानम् = `SW${अनुक्रमः}`;
    }
  }

  पिनमात्रिकासारिणीचित्रणम्();
  पिनमात्रिकानवीनकरणम्();
  प्रान्तस्थानाभिलेखवर्धनम्(`[GPIO Matrix] Preset: ${कुञ्चिकासङ्ख्या} Inputs, ${प्रदीपसङ्ख्या} Outputs`);
}

function पिनसङ्कलकप्राक्कल्पनाप्रवर्तनम्() {
  स्थितिः.पिनमात्रिकाः.forEach(प => प.भूमिका = 'निवेशः');

  // Inputs: P40=A, P41=B, P42=Cin
  if (स्थितिः.पिनमात्रिकाः[40]) { स्थितिः.पिनमात्रिकाः[40].भूमिका = 'निवेशः'; स्थितिः.पिनमात्रिकाः[40].अभिधानम् = 'A'; }
  if (स्थितिः.पिनमात्रिकाः[41]) { स्थितिः.पिनमात्रिकाः[41].भूमिका = 'निवेशः'; स्थितिः.पिनमात्रिकाः[41].अभिधानम् = 'B'; }
  if (स्थितिः.पिनमात्रिकाः[42]) { स्थितिः.पिनमात्रिकाः[42].भूमिका = 'निवेशः'; स्थितिः.पिनमात्रिकाः[42].अभिधानम् = 'Cin'; }

  // Outputs: P95=SUM, P96=Cout
  if (स्थितिः.पिनमात्रिकाः[95]) { स्थितिः.पिनमात्रिकाः[95].भूमिका = 'निर्गमः'; स्थितिः.पिनमात्रिकाः[95].अभिधानम् = 'SUM'; }
  if (स्थितिः.पिनमात्रिकाः[96]) { स्थितिः.पिनमात्रिकाः[96].भूमिका = 'निर्गमः'; स्थितिः.पिनमात्रिकाः[96].अभिधानम् = 'Cout'; }

  पिनमात्रिकासारिणीचित्रणम्();
  पिनमात्रिकानवीनकरणम्();
  प्रान्तस्थानाभिलेखवर्धनम्('[GPIO Matrix] Preset Applied: Full Adder (A, B, Cin -> SUM, Cout)');
}

/* ==========================================================================
   0.2. JSON Export & Import Engine (जेएसओएन-आयात-निर्यात-संसाधनम्)
   ========================================================================== */
function पिनमात्रिकानिर्यातम्() {
  const निर्यातदत्तांशः = {
    मञ्चः: 'PivotVLSI Remote FPGA Lab Bench',
    कालमुद्रा: new Date().toISOString(),
    सक्रियकुञ्चिकासङ्ख्या: स्थितिः.कुञ्चिकासङ्ख्या,
    सक्रियप्रदीपसङ्ख्या: स्थितिः.प्रदीपसङ्ख्या,
    पिनविन्यासः: स्थितिः.पिनमात्रिकाः.map(प => ({
      पिनक्रमाङ्कः: प.पिनक्रमाङ्कः,
      अभिधानम्: प.अभिधानम्,
      भूमिका: (प.भूमिका === 'निर्गमः' || प.भूमिका === 'प्रदीपः') ? 'Output' : 'Input',
      फलकविवरणम्: प.फलकविवरणम्,
      व्याख्या: प.व्याख्या
    }))
  };

  const पाठ्यसामग्री = JSON.stringify(निर्यातदत्तांशः, null, 2);
  const सञ्चिकाद्व्यंशः = new Blob([पाठ्यसामग्री], { type: 'application/json' });
  const अवतरणसम्पर्कः = document.createElement('a');
  अवतरणसम्पर्कः.href = URL.createObjectURL(सञ्चिकाद्व्यंशः);
  अवतरणसम्पर्कः.download = `fpga_pin_config_${Date.now()}.json`;
  document.body.appendChild(अवतरणसम्पर्कः);
  अवतरणसम्पर्कः.click();
  document.body.removeChild(अवतरणसम्पर्कः);
  URL.revokeObjectURL(अवतरणसम्पर्कः.href);

  प्रान्तस्थानाभिलेखवर्धनम्(`[GPIO Matrix JSON] Exported ${स्थितिः.पिनमात्रिकाः.length} pin configurations.`);
}

function पिनमात्रिकाआयातम्(सञ्चिका) {
  const वाचकः = new FileReader();
  वाचकः.onload = (घटना) => {
    try {
      const आयातितः = JSON.parse(घटना.target.result);
      const विन्याससूची = आयातितः.पिनविन्यासः || (Array.isArray(आयातितः) ? आयातितः : null);

      if (!विन्याससूची || !Array.isArray(विन्याससूची)) {
        throw new Error('Invalid pin matrix format: array not found');
      }

      विन्याससूची.forEach(आयातितपिनः => {
        const वर्तमानपिनः = स्थितिः.पिनमात्रिकाः.find(प => प.पिनक्रमाङ्कः === आयातितपिनः.पिनक्रमाङ्कः);
        if (वर्तमानपिनः) {
          if (आयातितपिनः.अभिधानम्) वर्तमानपिनः.अभिधानम् = आयातितपिनः.अभिधानम्;
          if (आयातितपिनः.भूमिका) {
            const भूमिका = String(आयातितपिनः.भूमिका).toLowerCase();
            वर्तमानपिनः.भूमिका = (भूमिका.includes('output') || भूमिका.includes('निर्गम') || भूमिका.includes('led')) ? 'निर्गमः' : 'निवेशः';
          }
        }
      });

      पिनमात्रिकासारिणीचित्रणम्();
      पिनमात्रिकानवीनकरणम्();
      प्रान्तस्थानाभिलेखवर्धनम्(`[GPIO Matrix JSON] Imported pin configuration from "${सञ्चिका.name}"`);
    } catch (प्रमादः) {
      alert('Error parsing JSON Pin Configuration: ' + प्रमादः.message);
      प्रान्तस्थानाभिलेखवर्धनम्('[GPIO Matrix JSON Error] ' + प्रमादः.message);
    }
  };
  वाचकः.readAsText(सञ्चिका);
}

/* ==========================================================================
   0.3. Lattice Preference File (.lpf) Export & Import Engine
   (एलपीएफ-आयात-निर्यात-संसाधनम्)
   ========================================================================== */
function पिनएलपीएफनिर्यातम्() {
  const कालमुद्रा = new Date().toISOString();
  let एलपीएफपाठ्यम् = `# =============================================================================\n`;
  एलपीएफपाठ्यम् += `# Lattice ECP5 Preference File (.lpf)\n`;
  एलपीएफपाठ्यम् += `# Generated by PivotVLSI Remote FPGA Lab Bench (https://pivotvlsi.in)\n`;
  एलपीएफपाठ्यम् += `# Generated on: ${कालमुद्रा}\n`;
  एलपीएफपाठ्यम् += `# Active Inputs (Switches): ${स्थितिः.कुञ्चिकासङ्ख्या} | Active Outputs (LEDs): ${स्थितिः.प्रदीपसङ्ख्या}\n`;
  एलपीएफपाठ्यम् += `# =============================================================================\n\n`;
  एलपीएफपाठ्यम् += `COMMERCIAL ;\n`;
  एलपीएफपाठ्यम् += `BLOCK RESETPATHS ;\n`;
  एलपीएफपाठ्यम् += `BLOCK ASYNCPATHS ;\n\n`;
  एलपीएफपाठ्यम् += `# -----------------------------------------------------------------------------\n`;
  एलपीएफपाठ्यम् += `# Pin Constraints (LOCATE & IOBUF)\n`;
  एलपीएफपाठ्यम् += `# -----------------------------------------------------------------------------\n`;

  स्थितिः.पिनमात्रिकाः.forEach(पिनविवरणम् => {
    const संकेतनाम = (पिनविवरणम्.अभिधानम् || `PIN_${पिनविवरणम्.पिनक्रमाङ्कः}`).trim();
    const स्थानम् = `P${पिनविवरणम्.पिनक्रमाङ्कः}`;
    const भूमिका = (पिनविवरणम्.भूमिका === 'निर्गमः' || पिनविवरणम्.भूमिका === 'प्रदीपः') ? 'OUTPUT' : 'INPUT';

    एलपीएफपाठ्यम् += `# ${पिनविवरणम्.फलकविवरणम्} (${पिनविवरणम्.व्याख्या || ''})\n`;
    एलपीएफपाठ्यम् += `LOCATE COMP "${संकेतनाम}" SITE "${स्थानम्}" ;\n`;
    if (भूमिका === 'OUTPUT') {
      एलपीएफपाठ्यम् += `IOBUF PORT "${संकेतनाम}" IO_TYPE=LVCMOS33 DRIVE=8 SLEWRATE=FAST ;\n\n`;
    } else {
      एलपीएफपाठ्यम् += `IOBUF PORT "${संकेतनाम}" IO_TYPE=LVCMOS33 PULLMODE=DOWN ;\n\n`;
    }
  });

  const सञ्चिकाद्व्यंशः = new Blob([एलपीएफपाठ्यम्], { type: 'text/plain;charset=utf-8' });
  const अवतरणसम्पर्कः = document.createElement('a');
  अवतरणसम्पर्कः.href = URL.createObjectURL(सञ्चिकाद्व्यंशः);
  अवतरणसम्पर्कः.download = `pivotvlsi_pins_${Date.now()}.lpf`;
  document.body.appendChild(अवतरणसम्पर्कः);
  अवतरणसम्पर्कः.click();
  document.body.removeChild(अवतरणसम्पर्कः);
  URL.revokeObjectURL(अवतरणसम्पर्कः.href);
  प्रान्तस्थानाभिलेखवर्धनम्(`[LPF Export] Generated and downloaded Lattice .lpf constraints file.`);
}

function पिनएलपीएफआयातम्(सञ्चिका) {
  if (!सञ्चिका) return;
  const वाचकः = new FileReader();
  वाचकः.onload = (घटना) => {
    try {
      const पाठ्यम् = घटना.target.result;
      const पङ्क्तयः = पाठ्यम्.split(/\r?\n/);

      const स्थानमानचित्रम् = new Map();
      const भूमिकाचित्रम् = new Map();

      // First pass: scan for LOCATE COMP and IOBUF PORT directives
      पङ्क्तयः.forEach(पङ्क्तिः => {
        const स्वच्छपङ्क्तिः = पङ्क्तिः.trim();
        if (!स्वच्छपङ्क्तिः || स्वच्छपङ्क्तिः.startsWith('#') || स्वच्छपङ्क्तिः.startsWith('//')) return;

        // Pattern 1: LOCATE COMP "sig_name" SITE "Pxx" ; (quotes optional)
        const स्थानप्राप्तिः = स्वच्छपङ्क्तिः.match(/LOCATE\s+COMP\s+["']?([^"';\s]+)["']?\s+SITE\s+["']?([^"';\s]+)["']?/i);
        if (स्थानप्राप्तिः) {
          const संकेतनाम = स्थानप्राप्तिः[1].trim();
          const स्थानम् = स्थानप्राप्तिः[2].trim().toUpperCase();
          स्थानमानचित्रम्.set(स्थानम्, संकेतनाम);
        }

        // Pattern 2: IOBUF PORT "sig_name" [attributes]
        const दिशाप्राप्तिः = स्वच्छपङ्क्तिः.match(/IOBUF\s+PORT\s+["']?([^"';\s]+)["']?\s+([^;]+)/i);
        if (दिशाप्राप्तिः) {
          const संकेतनाम = दिशाप्राप्तिः[1].trim();
          const विशेषताः = दिशाप्राप्तिः[2].toUpperCase();
          if (विशेषताः.includes('DIR=OUTPUT') || विशेषताः.includes('DRIVE=') || विशेषताः.includes('SLEWRATE=')) {
            भूमिकाचित्रम्.set(संकेतनाम, 'निर्गमः');
          } else if (विशेषताः.includes('DIR=INPUT') || विशेषताः.includes('PULLMODE=') || विशेषताः.includes('OPENDRAIN=')) {
            भूमिकाचित्रम्.set(संकेतनाम, 'निवेशः');
          }
        }
      });

      let नवीकृतपिनसङ्ख्या = 0;

      // Update pins matching pin site "P1", "P40", or matching Header patterns "P1.5", etc.
      स्थितिः.पिनमात्रिकाः.forEach(प => {
        const प्राथमिकस्थानम् = `P${प.पिनक्रमाङ्कः}`;
        let संकेतनाम = स्थानमानचित्रम्.get(प्राथमिकस्थानम्);

        if (!संकेतनाम) {
          // Look up by header site string inside फलकविवरणम् (e.g. "Header P3.1")
          for (const [स्थानकीली, मानसंकेतः] of स्थानमानचित्रम्.entries()) {
            if (प.फलकविवरणम् && प.फलकविवरणम्.toUpperCase().includes(स्थानकीली)) {
              संकेतनाम = मानसंकेतः;
              break;
            }
          }
        }

        if (संकेतनाम) {
          प.अभिधानम् = संकेतनाम;
          नवीकृतपिनसङ्ख्या++;

          if (भूमिकाचित्रम्.has(संकेतनाम)) {
            प.भूमिका = भूमिकाचित्रम्.get(संकेतनाम);
          } else {
            // Heuristic fallback if IOBUF not explicitly set: name contains led, out, q -> output
            const लघुनाम = संकेतनाम.toLowerCase();
            if (लघुनाम.startsWith('led') || लघुनाम.startsWith('out') || लघुनाम.startsWith('q') || लघुनाम.includes('dout')) {
              प.भूमिका = 'निर्गमः';
            }
          }
        }
      });

      पिनमात्रिकासारिणीचित्रणम्();
      पिनमात्रिकानवीनकरणम्();
      प्रान्तस्थानाभिलेखवर्धनम्(`[LPF Import] Successfully imported ${नवीकृतपिनसङ्ख्या} pin constraints from "${सञ्चिका.name}". GUI updated.`);
    } catch (प्रमादः) {
      alert('Error parsing Lattice LPF file: ' + प्रमादः.message);
      प्रान्तस्थानाभिलेखवर्धनम्('[LPF Import Error] ' + प्रमादः.message);
    }
  };
  वाचकः.readAsText(सञ्चिका);
}

/* ==========================================================================
   1. Slide Switches SW[N-1:0] (P2-A P36..P51)
   ========================================================================== */
function कुञ्चिकारम्भः() {
  const सङ्ख्यावरणम् = document.getElementById('कुञ्चिकासङ्ख्यावरणम्');
  if (सङ्ख्यावरणम्) {
    सङ्ख्यावरणम्.addEventListener('change', (घटना) => {
      स्थितिः.कुञ्चिकासङ्ख्या = parseInt(घटना.target.value, 10);
      कुञ्चिकापुनश्चित्रणम्();
    });
  }

  // Quick Action Buttons
  const शून्यनुत्तकम् = document.getElementById('नुत्तककुञ्चिकासर्वशून्यम्');
  if (शून्यनुत्तकम्) {
    शून्यनुत्तकम्.addEventListener('click', () => {
      स्थितिः.कुञ्चिकाः.fill(0);
      कुञ्चिकानिवेशसमकालिकता();
      कुञ्चिकातन्त्रांशप्रेषणम्();
    });
  }

  const एकनुत्तकम् = document.getElementById('नुत्तककुञ्चिकासर्वैकम्');
  if (एकनुत्तकम्) {
    एकनुत्तकम्.addEventListener('click', () => {
      for (let अनुक्रमः = 0; अनुक्रमः < स्थितिः.कुञ्चिकासङ्ख्या; अनुक्रमः++) {
        स्थितिः.कुञ्चिकाः[अनुक्रमः] = 1;
      }
      कुञ्चिकानिवेशसमकालिकता();
      कुञ्चिकातन्त्रांशप्रेषणम्();
    });
  }

  कुञ्चिकापुनश्चित्रणम्();
}

function कुञ्चिकापुनश्चित्रणम्() {
  const पत्रकम् = document.getElementById('कुञ्चिकापत्रकम्');
  const धारकः = document.getElementById('कुञ्चिकाधारकः');
  const शीर्षकपाठ्यम् = document.getElementById('कुञ्चिकाशीर्षकपाठ्यम्');

  const कुञ्चिकापिनगणाः = स्थितिः.पिनमात्रिकाः.filter(प => प.भूमिका === 'निवेशः' || प.भूमिका === 'कुञ्चिका');
  स्थितिः.कुञ्चिकासङ्ख्या = कुञ्चिकापिनगणाः.length;

  if (स्थितिः.कुञ्चिकासङ्ख्या === 0) {
    if (पत्रकम्) पत्रकम्.style.display = 'none';
    कुञ्चिकावाचननवीकरणम्();
    return;
  }
  if (पत्रकम्) पत्रकम्.style.display = 'block';

  if (शीर्षकपाठ्यम्) {
    शीर्षकपाठ्यम्.textContent = `Configured Input Switches (${स्थितिः.कुञ्चिकासङ्ख्या} Active)`;
  }

  if (!धारकः) return;
  धारकः.innerHTML = '';
  धारकः.style.gridTemplateColumns = `repeat(${Math.min(8, Math.max(2, स्थितिः.कुञ्चिकासङ्ख्या))}, 1fr)`;

  for (let अनुक्रमः = स्थितिः.कुञ्चिकासङ्ख्या - 1; अनुक्रमः >= 0; अनुक्रमः--) {
    const एककम् = document.createElement('div');
    एककम्.className = 'कुञ्चिकैककम्';

    const पिनविवरणम् = कुञ्चिकापिनगणाः[अनुक्रमः];
    const पिननाम = (पिनविवरणम् && पिनविवरणम्.अभिधानम्) ? पिनविवरणम्.अभिधानम् : `SW${अनुक्रमः}`;
    const पिनसङ्ख्या = पिनविवरणम् ? पिनविवरणम्.पिनक्रमाङ्कः : अनुक्रमः;

    एककम्.innerHTML = `
      <input type="text" class="कुञ्चिकासंकेतपेटिका" id="कुञ्चिकासंकेतः_${पिनसङ्ख्या}" value="${पिननाम}" maxlength="14" title="RTL Signal Name (Click to edit)">
      <label class="परिवर्तककुञ्चिका" title="Physical Pin: P${पिनसङ्ख्या}">
        <input type="checkbox" data-sw="${अनुक्रमः}" id="कुञ्चिकानिवेश_${अनुक्रमः}">
        <span class="सर्पककुञ्चिका"></span>
      </label>
      <span class="कुञ्चिकास्थितिमानम्" id="कुञ्चिकामान_${अनुक्रमः}">0</span>
    `;
    धारकः.appendChild(एककम्);

    // Live sync input textbox with RTL pin matrix
    const नामपेटिका = एककम्.querySelector(`#कुञ्चिकासंकेतः_${पिनसङ्ख्या}`);
    if (नामपेटिका) {
      नामपेटिका.addEventListener('input', (घटना) => {
        const नवनाम = घटना.target.value || `SW${अनुक्रमः}`;
        if (पिनविवरणम्) पिनविवरणम्.अभिधानम् = नवनाम;

        // Also update table row in left pane if present
        const सारिणीक्षेत्रम् = document.getElementById(`पिननाम_${पिनसङ्ख्या}`);
        if (सारिणीक्षेत्रम्) सारिणीक्षेत्रम्.value = नवनाम;
      });
    }

    const निवेशः = एककम्.querySelector('input[type="checkbox"]');
    if (निवेशः) {
      निवेशः.checked = स्थितिः.कुञ्चिकाः[अनुक्रमः] === 1;
      निवेशः.addEventListener('change', (घटना) => {
        स्थितिः.कुञ्चिकाः[अनुक्रमः] = घटना.target.checked ? 1 : 0;
        कुञ्चिकावाचननवीकरणम्();
        कुञ्चिकातन्त्रांशप्रेषणम्();
      });
    }

    const मानतत्त्वम् = एककम्.querySelector('.कुञ्चिकास्थितिमानम्');
    if (मानतत्त्वम्) {
      मानतत्त्वम्.textContent = स्थितिः.कुञ्चिकाः[अनुक्रमः] || 0;
      मानतत्त्वम्.classList.toggle('सक्रियम्', स्थितिः.कुञ्चिकाः[अनुक्रमः] === 1);
    }
  }

  कुञ्चिकावाचननवीकरणम्();
}

function कुञ्चिकानिवेशसमकालिकता() {
  for (let अनुक्रमः = 0; अनुक्रमः < स्थितिः.कुञ्चिकासङ्ख्या; अनुक्रमः++) {
    const निवेशतत्त्वम् = document.getElementById(`कुञ्चिकानिवेश_${अनुक्रमः}`);
    if (निवेशतत्त्वम्) निवेशतत्त्वम्.checked = स्थितिः.कुञ्चिकाः[अनुक्रमः] === 1;
    const मानतत्त्वम् = document.getElementById(`कुञ्चिकामान_${अनुक्रमः}`);
    if (मानतत्त्वम्) {
      मानतत्त्वम्.textContent = स्थितिः.कुञ्चिकाः[अनुक्रमः];
      मानतत्त्वम्.classList.toggle('सक्रियम्', स्थितिः.कुञ्चिकाः[अनुक्रमः] === 1);
    }
  }
  कुञ्चिकावाचननवीकरणम्();
}

function कुञ्चिकावाचननवीकरणम्() {
  let षोडशसङ्ख्या = 0;
  for (let अनुक्रमः = 0; अनुक्रमः < स्थितिः.कुञ्चिकासङ्ख्या; अनुक्रमः++) {
    if (स्थितिः.कुञ्चिकाः[अनुक्रमः]) षोडशसङ्ख्या |= (1 << अनुक्रमः);
    const मानतत्त्वम् = document.getElementById(`कुञ्चिकामान_${अनुक्रमः}`);
    if (मानतत्त्वम्) {
      मानतत्त्वम्.textContent = स्थितिः.कुञ्चिकाः[अनुक्रमः];
      मानतत्त्वम्.classList.toggle('सक्रियम्', स्थितिः.कुञ्चिकाः[अनुक्रमः] === 1);
    }
  }
  const पददैर्घ्यम् = Math.max(1, Math.ceil(स्थितिः.कुञ्चिकासङ्ख्या / 4));
  const षोडशसूक्ष्मसूत्रम् = '0x' + (षोडशसङ्ख्या >>> 0).toString(16).toUpperCase().padStart(पददैर्घ्यम्, '0');
  const हेक्सतत्त्वम् = document.getElementById('कुञ्चिकाषोडशमानम्');
  if (हेक्सतत्त्वम्) हेक्सतत्त्वम्.textContent = `HEX: ${षोडशसूक्ष्मसूत्रम्}`;
  सुलभसूचनानवीकरणम्();
}

function कुञ्चिकातन्त्रांशप्रेषणम्() {
  const मानतत्त्वम् = document.getElementById('कुञ्चिकाषोडशमानम्');
  if (मानतत्त्वम्) {
    प्रान्तस्थानाभिलेखवर्धनम्(`[P2-A SmartPin] Updated Switches SW[${स्थितिः.कुञ्चिकासङ्ख्या - 1}:0] -> ${मानतत्त्वम्.textContent}`);
  }
}

/* ==========================================================================
   2. Momentary Hardware Push Buttons BTN[3:0]
   ========================================================================== */
function नुत्तकारम्भः() {
  for (let अनुक्रमः = 0; अनुक्रमः < 4; अनुक्रमः++) {
    const नुत्तकतत्त्वम् = document.getElementById(`नुत्तकप्रपीडनम्${अनुक्रमः}`);
    const नामपट्टिका = document.getElementById(`नुत्तकनामपट्टिका${अनुक्रमः}`);
    if (!नुत्तकतत्त्वम्) continue;

    const प्रपीडनप्रबन्धकः = (घटना) => {
      घटना.preventDefault();
      स्थितिः.नुत्तकाः[अनुक्रमः] = 1;
      नुत्तकतत्त्वम्.classList.add('प्रपीडितम्');
      नामपट्टिका.textContent = 'HIGH (1)';
      नामपट्टिका.style.color = '#f43f5e';
      if (नामपट्टिका) {
        नामपट्टिका.textContent = 'HIGH (1)';
        नामपट्टिका.style.color = '#f43f5e';
      }
      नुत्तकस्पन्दनप्रवर्तनम्(अनुक्रमः, 1);
    };

    const विमोचनप्रबन्धकः = (घटना) => {
      घटना.preventDefault();
      स्थितिः.नुत्तकाः[अनुक्रमः] = 0;
      नुत्तकतत्त्वम्.classList.remove('प्रपीडितम्');
      नामपट्टिका.textContent = 'RELEASED';
      नामपट्टिका.style.color = '';
      if (नामपट्टिका) {
        नामपट्टिका.textContent = 'RELEASED';
        नामपट्टिका.style.color = '';
      }
      नुत्तकस्पन्दनप्रवर्तनम्(अनुक्रमः, 0);
    };

    नुत्तकतत्त्वम्.addEventListener('mousedown', प्रपीडनप्रबन्धकः);
    नुत्तकतत्त्वम्.addEventListener('mouseup', विमोचनप्रबन्धकः);
    नुत्तकतत्त्वम्.addEventListener('mouseleave', विमोचनप्रबन्धकः);
    नुत्तकतत्त्वम्.addEventListener('touchstart', प्रपीडनप्रबन्धकः);
    नुत्तकतत्त्वम्.addEventListener('touchend', विमोचनप्रबन्धकः);
  }
}

function नुत्तकस्पन्दनप्रवर्तनम्(नुत्तकानुक्रमः, स्तरः) {
  if (स्तरः === 1) {
    प्रान्तस्थानाभिलेखवर्धनम्(`[P2-A SmartPin] BTN${नुत्तकानुक्रमः} Asserted HIGH (P5${2 + नुत्तकानुक्रमः})`);
    if (नुत्तकानुक्रमः === 0) {
      स्थितिः.सप्तखण्डमानम् = (स्थितिः.सप्तखण्डमानम् + 1) % 10000;
      सप्तखण्डप्रदर्शननवीकरणम्();
    }
  }
  सुलभसूचनानवीकरणम्();
}

/* ==========================================================================
   3. Outbound LEDs and 7-Segment Display (Ext P5 & P2-B)
   ========================================================================== */
function प्रदीपारम्भः() {
  const सङ्ख्यावरणम् = document.getElementById('प्रदीपसङ्ख्यावरणम्');
  if (सङ्ख्यावरणम्) {
    सङ्ख्यावरणम्.addEventListener('change', (घटना) => {
      स्थितिः.प्रदीपसङ्ख्या = parseInt(घटना.target.value, 10);
      प्रदीपपुनश्चित्रणम्();
    });
  }

  प्रदीपपुनश्चित्रणम्();
}

function प्रदीपपुनश्चित्रणम्() {
  const पत्रकम् = document.getElementById('प्रदीपपत्रकम्');
  const पात्रम् = document.getElementById('प्रदीपधारकः');
  const शीर्षकपाठ्यम् = document.getElementById('प्रदीपशीर्षकपाठ्यम्');

  const प्रदीपपिनगणाः = स्थितिः.पिनमात्रिकाः.filter(प => प.भूमिका === 'निर्गमः' || प.भूमिका === 'प्रदीपः');
  स्थितिः.प्रदीपसङ्ख्या = प्रदीपपिनगणाः.length;

  if (स्थितिः.प्रदीपसङ्ख्या === 0) {
    if (पत्रकम्) पत्रकम्.style.display = 'none';
    प्रदीपप्रदर्शननवीकरणम्();
    return;
  }
  if (पत्रकम्) पत्रकम्.style.display = 'block';

  if (शीर्षकपाठ्यम्) {
    शीर्षकपाठ्यम्.textContent = `Configured Output LEDs (${स्थितिः.प्रदीपसङ्ख्या} Active)`;
  }

  if (!पात्रम्) return;
  पात्रम्.innerHTML = '';
  पात्रम्.style.gridTemplateColumns = `repeat(${Math.min(8, Math.max(2, स्थितिः.प्रदीपसङ्ख्या))}, 1fr)`;

  for (let अनुक्रमः = स्थितिः.प्रदीपसङ्ख्या - 1; अनुक्रमः >= 0; अनुक्रमः--) {
    const एककम् = document.createElement('div');
    एककम्.className = 'प्रदीपैककम्';

    const पिनविवरणम् = प्रदीपपिनगणाः[अनुक्रमः];
    const पिननाम = (पिनविवरणम् && पिनविवरणम्.अभिधानम्) ? पिनविवरणम्.अभिधानम् : `LED${अनुक्रमः}`;
    const पिनसङ्ख्या = पिनविवरणम् ? पिनविवरणम्.पिनक्रमाङ्कः : अनुक्रमः;

    एककम्.innerHTML = `
      <div class="प्रदीपगोलम्" id="प्रदीपगोल_${अनुक्रमः}"></div>
      <input type="text" class="प्रदीपसंकेतपेटिका" id="प्रदीपसंकेतः_${पिनसङ्ख्या}" value="${पिननाम}" maxlength="14" title="RTL Signal Name (Click to edit)">
    `;
    पात्रम्.appendChild(एककम्);

    // Live sync input textbox with RTL pin matrix
    const नामपेटिका = एककम्.querySelector(`#प्रदीपसंकेतः_${पिनसङ्ख्या}`);
    if (नामपेटिका) {
      नामपेटिका.addEventListener('input', (घटना) => {
        const नवनाम = घटना.target.value || `LED${अनुक्रमः}`;
        if (पिनविवरणम्) पिनविवरणम्.अभिधानम् = नवनाम;

        // Also update table row in left pane if present
        const सारिणीक्षेत्रम् = document.getElementById(`पिननाम_${पिनसङ्ख्या}`);
        if (सारिणीक्षेत्रम्) सारिणीक्षेत्रम्.value = नवनाम;
      });
    }
  }
  प्रदीपप्रदर्शननवीकरणम्();
}

function प्रदीपप्रदर्शननवीकरणम्() {
  let षोडशसङ्ख्या = 0;
  for (let अनुक्रमः = 0; अनुक्रमः < स्थितिः.प्रदीपसङ्ख्या; अनुक्रमः++) {
    const दीपकतत्त्वम् = document.getElementById(`प्रदीपगोल_${अनुक्रमः}`);
    if (दीपकतत्त्वम्) {
      दीपकतत्त्वम्.classList.toggle('प्रदीप्तम्', स्थितिः.प्रदीपाः[अनुक्रमः] === 1);
    }
    if (स्थितिः.प्रदीपाः[अनुक्रमः]) षोडशसङ्ख्या |= (1 << अनुक्रमः);
  }
  const पददैर्घ्यम् = Math.max(1, Math.ceil(स्थितिः.प्रदीपसङ्ख्या / 4));
  const षोडशसूक्ष्मसूत्रम् = '0x' + (षोडशसङ्ख्या >>> 0).toString(16).toUpperCase().padStart(पददैर्घ्यम्, '0');
  const हेक्सतत्त्वम् = document.getElementById('प्रदीपषोडशमानम्');
  if (हेक्सतत्त्वम्) हेक्सतत्त्वम्.textContent = `HEX: ${षोडशसूक्ष्मसूत्रम्}`;
  सुलभसूचनानवीकरणम्();
}

function सप्तखण्डप्रदर्शननवीकरणम्() {
  const सूत्रम् = स्थितिः.सप्तखण्डमानम्.toString().padStart(4, '0');
  const अङ्क३ = document.getElementById('सप्तखण्डाङ्कः३');
  const अङ्क२ = document.getElementById('सप्तखण्डाङ्कः२');
  const अङ्क१ = document.getElementById('सप्तखण्डाङ्कः१');
  const अङ्क० = document.getElementById('सप्तखण्डाङ्कः०');
  const दशमानम् = document.getElementById('सप्तखण्डदशमानमानम्');

  if (अङ्क३) अङ्क३.textContent = सूत्रम्[0];
  if (अङ्क२) अङ्क२.textContent = सूत्रम्[1];
  if (अङ्क१) अङ्क१.textContent = सूत्रम्[2];
  if (अङ्क०) अङ्क०.textContent = सूत्रम्[3];
  if (दशमानम्) दशमानम्.textContent = `DEC: ${सूत्रम्}`;
  सुलभसूचनानवीकरणम्();
}

/* ==========================================================================
   4. NCO Clock Generator (P2-A Pin 35)
   ========================================================================== */
function घटिकानियन्त्रणारम्भः() {
  const सर्पकः = document.getElementById('घटिकासर्पकः');
  const आवृत्तिप्रदर्शनम् = document.getElementById('घटिकावृत्तिप्रदर्शनम्');
  const आवृत्तिफलकम् = document.getElementById('आवृत्तिमानम्');
  if (सर्पकः) {
    सर्पकः.addEventListener('input', (घटना) => {
      स्थितिः.घटिकामानम् = parseInt(घटना.target.value, 10);
      घटिकामानव्यवस्थापनम्(स्थितिः.घटिकामानम्);
    });
  }

  document.querySelectorAll('[data-clk]').forEach(नुत्तकतत्त्वम् => {
    नुत्तकतत्त्वम्.addEventListener('click', (घटना) => {
      const आवृत्तिः = parseInt(घटना.target.getAttribute('data-clk'), 10);
      if (सर्पकः) सर्पकः.value = आवृत्तिः;
      स्थितिः.घटिकामानम् = आवृत्तिः;
      घटिकामानव्यवस्थापनम्(आवृत्तिः);
    });
  });

  const स्पन्दनुत्तकम् = document.getElementById('नुत्तकैकपदघटिका');
  if (स्पन्दनुत्तकम्) {
    स्पन्दनुत्तकम्.addEventListener('click', () => {
      प्रान्तस्थानाभिलेखवर्धनम्(`[P2-A NCO] Injected Single Clock Pulse (50ns strobe on P35)`);
      स्थितिः.सप्तखण्डमानम् = (स्थितिः.सप्तखण्डमानम् + 1) % 10000;
      सप्तखण्डप्रदर्शननवीकरणम्();
    });
  }
}

function घटिकामानव्यवस्थापनम्(आवृत्तिः) {
  let पाठ्यम् = '';
  if (आवृत्तिः >= 1000000) {
    पाठ्यम् = (आवृत्तिः / 1000000).toFixed(2) + ' MHz';
  } else if (आवृत्तिः >= 1000) {
    पाठ्यम् = (आवृत्तिः / 1000).toFixed(1) + ' kHz';
  } else {
    पाठ्यम् = आवृत्तिः + ' Hz';
  }
  const प्रदर्शनम् = document.getElementById('घटिकावृत्तिप्रदर्शनम्');
  const आवृत्तिमानम् = document.getElementById('आवृत्तिमानम्');
  if (प्रदर्शनम्) प्रदर्शनम्.textContent = पाठ्यम्;
  if (आवृत्तिमानम्) आवृत्तिमानम्.textContent = पाठ्यम्;
}

/* ==========================================================================
   5. FPGA Bitstream Loader & Gate Controller (openFPGALoader)
   Disables the workbench until a bitstream is programmed, then unlocks bench.
   ========================================================================== */
function संस्कारकारम्भः() {
  const निक्षेपस्थलम् = document.getElementById('निक्षेपस्थलम्');
  const सञ्चिकानिवेशः = document.getElementById('द्व्यंशप्रवाहनिवेशः');
  const अन्वेषणनुत्तकम् = document.getElementById('नुत्तकसञ्चिकान्वेषणम्');
  const प्रात्यक्षिकनुत्तकम् = document.getElementById('नुत्तकप्रात्यक्षिककम्पनम्');
  const पुनरारम्भनुत्तकम् = document.getElementById('नुत्तकपुनरारम्भः');
  const द्व्यंशपरिवर्तननुत्तकम् = document.getElementById('नुत्तकद्व्यंशपरिवर्तनम्');

  if (अन्वेषणनुत्तकम् && सञ्चिकानिवेशः) {
    अन्वेषणनुत्तकम्.addEventListener('click', () => सञ्चिकानिवेशः.click());
    सञ्चिकानिवेशः.addEventListener('change', (घटना) => {
      if (घटना.target.files.length > 0) {
        चितद्व्यंशप्रवाहग्रहणम्(घटना.target.files[0]);
      }
    });
  }

  if (निक्षेपस्थलम्) {
    निक्षेपस्थलम्.addEventListener('dragover', (घटना) => {
      घटना.preventDefault();
      निक्षेपस्थलम्.classList.add('कर्षणोपरि');
    });
    निक्षेपस्थलम्.addEventListener('dragleave', () => {
      निक्षेपस्थलम्.classList.remove('कर्षणोपरि');
    });
    निक्षेपस्थलम्.addEventListener('drop', (घटना) => {
      घटना.preventDefault();
      निक्षेपस्थलम्.classList.remove('कर्षणोपरि');
      if (घटना.dataTransfer.files.length > 0) {
        चितद्व्यंशप्रवाहग्रहणम्(घटना.dataTransfer.files[0]);
      }
    });
  }

  if (प्रात्यक्षिकनुत्तकम्) {
    प्रात्यक्षिकनुत्तकम्.addEventListener('click', () => {
      द्व्यंशप्रवाहप्रज्वलनम्('starter_counter_demo.bit', '64.2 KB');
    });
  }

  // "Change Bitstream" buttons lock the bench and re-enable the upload card
  if (पुनरारम्भनुत्तकम्) {
    पुनरारम्भनुत्तकम्.addEventListener('click', () => {
      कर्मपीठअवरोधनम्();
      प्रान्तस्थानाभिलेखवर्धनम्('[Hardware] Reset FPGA: Ready for new bitstream upload.');
    });
  }

  if (द्व्यंशपरिवर्तननुत्तकम्) {
    द्व्यंशपरिवर्तननुत्तकम्.addEventListener('click', () => {
      कर्मपीठअवरोधनम्();
      प्रान्तस्थानाभिलेखवर्धनम्('[Hardware] Reset FPGA: Ready for new bitstream upload.');
    });
  }
}

function चितद्व्यंशप्रवाहग्रहणम्(सञ्चिका) {
  const परिमाणपाठ्यम् = `${(सञ्चिका.size / 1024).toFixed(1)} KB`;
  प्रान्तस्थानाभिलेखवर्धनम्(`Loaded local bitstream: "${सञ्चिका.name}" (${परिमाणपाठ्यम्})`);
  द्व्यंशप्रवाहप्रज्वलनम्(सञ्चिका.name, परिमाणपाठ्यम्);
}

function द्व्यंशप्रवाहप्रज्वलनम्(सञ्चिकानाम, सञ्चिकापरिमाणम्) {
  स्थितिः.लोडकृतद्व्यंशसञ्चिका = सञ्चिकानाम;
  if (सञ्चिकापरिमाणम्) स्थितिः.लोडकृतद्व्यंशपरिमाणम् = सञ्चिकापरिमाणम्;
  const पात्रम् = document.getElementById('संस्कारप्रगतिधारकः');
  const दण्डः = document.getElementById('संस्कारप्रगतिदण्डः');
  const स्थितिपाठ्यम् = document.getElementById('संस्कारस्थितिपाठ्यम्');
  const प्रतिशतपाठ्यम् = document.getElementById('संस्कारप्रतिशतपाठ्यम्');

  if (पात्रम्) पात्रम्.style.display = 'flex';
  if (दण्डः) दण्डः.style.width = '0%';
  if (प्रतिशतपाठ्यम्) प्रतिशतपाठ्यम्.textContent = '0%';
  if (स्थितिपाठ्यम्) स्थितिपाठ्यम्.textContent = `Running openFPGALoader -c ft232H --bitstream ${सञ्चिकानाम}...`;

  let प्रगतिः = 0;
  const अन्तरालम् = setInterval(() => {
    प्रगतिः += 20;
    if (प्रगतिः > 100) प्रगतिः = 100;
    if (दण्डः) दण्डः.style.width = प्रगतिः + '%';
    if (प्रतिशतपाठ्यम्) प्रतिशतपाठ्यम्.textContent = प्रगतिः + '%';

    if (प्रगतिः === 40) {
      if (स्थितिपाठ्यम्) स्थितिपाठ्यम्.textContent = 'Erasing Lattice ECP5 SRAM sectors...';
    } else if (प्रगतिः === 80) {
      if (स्थितिपाठ्यम्) स्थितिपाठ्यम्.textContent = 'Transferring bitstream packets over JTAG (30MHz)...';
    } else if (प्रगतिः === 100) {
      clearInterval(अन्तरालम्);
      if (स्थितिपाठ्यम्) स्थितिपाठ्यम्.textContent = 'SUCCESS: ECP5 DONE Pin Asserted High. FPGA Online!';

      // Auto-configure starter preset for starter demo
      if (सञ्चिकानाम === 'starter_counter_demo.bit') {
        पिनप्राक्कल्पनाप्रवर्तनम्(8, 8);
      }

      setTimeout(() => {
        if (पात्रम्) पात्रम्.style.display = 'none';
        कर्मपीठउद्घाटनम्(); // UNLOCKS BENCH & DISABLES/HIDES UPLOAD GATE
      }, 1200);

      प्रान्तस्थानाभिलेखवर्धनम्(`[openFPGALoader] JTAG flash complete. Bitstream ${सञ्चिकानाम} active on ECP5-25F.`);
      प्रान्तस्थानाभिलेखवर्धनम्('[P2-B Monitor] Hardware Pin Sampling engaged.');
    }
  }, 200);
}

function कर्मपीठउद्घाटनम्() {
  const द्वारपटलम् = document.getElementById('द्व्यंशप्रवाहद्वारपटलम्');
  const अवरोधकवेष्टनम् = document.getElementById('कर्मपीठअवरोधकः');
  const सञ्चिकानामफलकम् = document.getElementById('लोडकृतद्व्यंशसञ्चिकानाम');
  const परिमाणफलकम् = document.getElementById('लोडकृतद्व्यंशपरिमाणम्');

  // Update Bitstream Loaded Status in GUI
  if (सञ्चिकानामफलकम्) {
    सञ्चिकानामफलकम्.textContent = स्थितिः.लोडकृतद्व्यंशसञ्चिका || 'bitstream.bit';
  }
  if (परिमाणफलकम्) {
    परिमाणफलकम्.textContent = स्थितिः.लोडकृतद्व्यंशपरिमाणम् ? `(${स्थितिः.लोडकृतद्व्यंशपरिमाणम्})` : '';
  }

  // Disable / Hide bitstream upload gate card
  if (द्वारपटलम्) द्वारपटलम्.style.display = 'none';

  // Enable / Show next part: Pin matrix and GUI (Switches & LEDs)
  if (अवरोधकवेष्टनम्) अवरोधकवेष्टनम्.style.display = 'block';

  // Trigger initial redraw of switches & LEDs
  कुञ्चिकापुनश्चित्रणम्();
  प्रदीपपुनश्चित्रणम्();
  प्रान्तस्थानाभिलेखवर्धनम्(`[GUI] Active bitstream: ${स्थितिः.लोडकृतद्व्यंशसञ्चिका}. Unlocked FPGA Pin Configuration & Interactive Controls.`);
}

function कर्मपीठअवरोधनम्() {
  const द्वारपटलम् = document.getElementById('द्व्यंशप्रवाहद्वारपटलम्');
  const अवरोधकवेष्टनम् = document.getElementById('कर्मपीठअवरोधकः');

  // Re-enable / Show bitstream upload gate card
  if (द्वारपटलम्) द्वारपटलम्.style.display = 'block';

  // Disable / Hide pin matrix and switches/LEDs
  if (अवरोधकवेष्टनम्) अवरोधकवेष्टनम्.style.display = 'none';
}

/* ==========================================================================
   6. 32-bit Data Bus Injection (D[31:0])
   ========================================================================== */
function दत्तपथनियन्त्रणारम्भः() {
  const दत्तपथनिवेशः = document.getElementById('दत्तपथषोडशनिवेशः');
  const लेखननुत्तकम् = document.getElementById('नुत्तकदत्तपथलेखनम्');
  const यादृच्छिकनुत्तकम् = document.getElementById('नुत्तकयादृच्छिकदत्तपथः');

  लेखननुत्तकम्.addEventListener('click', () => {
    const अपक्वमानम् = दत्तपथनिवेशः.value.trim();
    let मानम् = parseInt(अपक्वमानम्, 16);
    if (isNaN(मानम्)) मानम् = 0;
    स्थितिः.दत्तपथमानम् = मानम्;
    प्रान्तस्थानाभिलेखवर्धनम्(`[P2-A DMA] Strobed WR_EN with Bus D[31:0] = 0x${मानम्.toString(16).toUpperCase().padStart(8, '0')}`);

    स्थितिः.फलदत्तपथमानम् = (मानम् ^ 0xDEADBEEF) >>> 0;
    document.getElementById('फलितदत्तपथमानम्').textContent = '0x' + स्थितिः.फलदत्तपथमानम्.toString(16).toUpperCase().padStart(8, '0');
  });
  if (लेखननुत्तकम् && दत्तपथनिवेशः) {
    लेखननुत्तकम्.addEventListener('click', () => {
      const अपक्वमानम् = दत्तपथनिवेशः.value.trim();
      let मानम् = parseInt(अपक्वमानम्, 16);
      if (isNaN(मानम्)) मानम् = 0;
      स्थितिः.दत्तपथमानम् = मानम्;
      प्रान्तस्थानाभिलेखवर्धनम्(`[P2-A DMA] Strobed WR_EN with Bus D[31:0] = 0x${मानम्.toString(16).toUpperCase().padStart(8, '0')}`);

      स्थितिः.फलदत्तपथमानम् = (मानम् ^ 0xDEADBEEF) >>> 0;
      const फलिततत्त्वम् = document.getElementById('फलितदत्तपथमानम्');
      if (फलिततत्त्वम्) {
        फलिततत्त्वम्.textContent = '0x' + स्थितिः.फलदत्तपथमानम्.toString(16).toUpperCase().padStart(8, '0');
      }
    });
  }

  यादृच्छिकनुत्तकम्.addEventListener('click', () => {
    const यादृच्छिकमानम् = Math.floor(Math.random() * 0xFFFFFFFF);
    दत्तपथनिवेशः.value = '0x' + यादृच्छिकमानम्.toString(16).toUpperCase().padStart(8, '0');
    लेखननुत्तकम्.click();
  });
  if (यादृच्छिकनुत्तकम् && दत्तपथनिवेशः && लेखननुत्तकम्) {
    यादृच्छिकनुत्तकम्.addEventListener('click', () => {
      const यादृच्छिकमानम् = Math.floor(Math.random() * 0xFFFFFFFF);
      दत्तपथनिवेशः.value = '0x' + यादृच्छिकमानम्.toString(16).toUpperCase().padStart(8, '0');
      लेखननुत्तकम्.click();
    });
  }
}

/* ==========================================================================
   7. RISC-V SoC Linux / RTOS Terminal Console
   7. Parallax P2-A Direct File Ingest & Value Extraction Engine (Expert Mode)
   ========================================================================== */
function पैरलेक्ससञ्चिकानियन्त्रणारम्भः() {
  const निक्षेपस्थलम् = document.getElementById('पैरलेक्ससञ्चिकानिक्षेपस्थलम्');
  const सञ्चिकानिवेशः = document.getElementById('पैरलेक्ससञ्चिकानिवेशः');
  const अन्वेषणनुत्तकम् = document.getElementById('नुत्तकपैरलेक्ससञ्चिकान्वेषणम्');
  const प्रक्षेपनुत्तकम् = document.getElementById('नुत्तकपैरलेक्ससञ्चिकाप्रक्षेपः');
  const निर्यातनुत्तकम् = document.getElementById('नुत्तकपैरलेक्सफलितनिर्यातम्');
  const मार्जननुत्तकम् = document.getElementById('नुत्तकपैरलेक्समार्जनम्');

  if (अन्वेषणनुत्तकम् && सञ्चिकानिवेशः) {
    अन्वेषणनुत्तकम्.addEventListener('click', () => सञ्चिकानिवेशः.click());
    सञ्चिकानिवेशः.addEventListener('change', (घटना) => {
      if (घटना.target.files.length > 0) {
        पैरलेक्ससञ्चिकाग्रहणम्(घटना.target.files[0]);
      }
    });
  }

  if (निक्षेपस्थलम्) {
    निक्षेपस्थलम्.addEventListener('dragover', (घटना) => {
      घटना.preventDefault();
      निक्षेपस्थलम्.classList.add('कर्षणोपरि');
    });
    निक्षेपस्थलम्.addEventListener('dragleave', () => {
      निक्षेपस्थलम्.classList.remove('कर्षणोपरि');
    });
    निक्षेपस्थलम्.addEventListener('drop', (घटना) => {
      घटना.preventDefault();
      निक्षेपस्थलम्.classList.remove('कर्षणोपरि');
      if (घटना.dataTransfer.files.length > 0) {
        पैरलेक्ससञ्चिकाग्रहणम्(घटना.dataTransfer.files[0]);
      }
    });
  }

  if (प्रक्षेपनुत्तकम्) {
    प्रक्षेपनुत्तकम्.addEventListener('click', () => {
      पैरलेक्ससञ्चिकाप्रक्षेपचालनम्();
    });
  }

  if (निर्यातनुत्तकम्) {
    निर्यातनुत्तकम्.addEventListener('click', () => {
      पैरलेक्सफलितनिर्यातम्();
    });
  }

  if (मार्जननुत्तकम्) {
    मार्जननुत्तकम्.addEventListener('click', () => {
      पैरलेक्सदत्तांशमार्जनम्();
    });
  }
}

function पैरलेक्ससञ्चिकाग्रहणम्(सञ्चिका) {
  स्थितिः.पैरलेक्सदत्तांशसञ्चिका = सञ्चिका;
  const विवरणधारकः = document.getElementById('पैरलेक्सविवरणधारकः');
  const नामपाठ्यम् = document.getElementById('पैरलेक्ससञ्चिकानामपाठ्यम्');
  const परिमाणपाठ्यम् = document.getElementById('पैरलेक्ससञ्चिकापरिमाणपाठ्यम्');
  const शब्दसङ्ख्यापाठ्यम् = document.getElementById('पैरलेक्ससञ्चिकाशब्दसङ्ख्यापाठ्यम्');

  if (विवरणधारकः) विवरणधारकः.style.display = 'block';
  if (नामपाठ्यम्) नामपाठ्यम्.textContent = सञ्चिका.name;
  if (परिमाणपाठ्यम्) परिमाणपाठ्यम्.textContent = `${(सञ्चिका.size / 1024).toFixed(1)} KB`;

  const पाठकः = new FileReader();
  पाठकः.onload = (घटना) => {
    const बफरः = घटना.target.result;
    let शब्दव्यूहः = [];
    if (सञ्चिका.name.endsWith('.hex') || सञ्चिका.name.endsWith('.csv') || सञ्चिका.name.endsWith('.txt')) {
      const पाठ्यम् = new TextDecoder().decode(बफरः);
      const पङ्क्तयः = पाठ्यम्.split(/\r?\n/);
      for (let पङ्क्तिः of पङ्क्तयः) {
        const स्वच्छपङ्क्तिः = पङ्क्तिः.trim();
        if (!स्वच्छपङ्क्तिः || स्वच्छपङ्क्तिः.startsWith('#')) continue;
        const खण्डाः = स्वच्छपङ्क्तिः.split(/[,;\s]+/);
        for (let खण्डः of खण्डाः) {
          if (!खण्डः) continue;
          let मानम् = parseInt(खण्डः, खण्डः.startsWith('0x') || खण्डः.startsWith('0X') ? 16 : 10);
          if (isNaN(मानम्)) मानम् = parseInt(खण्डः, 16);
          if (!isNaN(मानम्)) शब्दव्यूहः.push(मानम् >>> 0);
        }
      }
    } else {
      const दृश्यावली = new DataView(बफरः);
      const शब्दसङ्ख्या = Math.floor(बफरः.byteLength / 4);
      for (let अनुक्रमः = 0; अनुक्रमः < शब्दसङ्ख्या; अनुक्रमः++) {
        शब्दव्यूहः.push(दृश्यावली.getUint32(अनुक्रमः * 4, false));
      }
    }

    if (शब्दव्यूहः.length === 0) {
      for (let अनुक्रमः = 0; अनुक्रमः < 32; अनुक्रमः++) {
        शब्दव्यूहः.push((0x10000000 + अनुक्रमः * 0x1111) >>> 0);
      }
    }

    स्थितिः.पैरलेक्सशब्दाः = शब्दव्यूहः;
    if (शब्दसङ्ख्यापाठ्यम्) शब्दसङ्ख्यापाठ्यम्.textContent = `${शब्दव्यूहः.length} Words`;
    प्रान्तस्थानाभिलेखवर्धनम्(`[Parallax P2-A] Loaded file "${सञ्चिका.name}" (${शब्दव्यूहः.length} words @ 32-bit). Ready for streaming.`);
  };
  पाठकः.readAsArrayBuffer(सञ्चिका);
}

function पैरलेक्ससञ्चिकाप्रक्षेपचालनम्() {
  if (स्थितिः.पैरलेक्सशब्दाः.length === 0) {
    स्थितिः.पैरलेक्सशब्दाः = [
      0x10000001, 0x10000002, 0x20000004, 0x40000008,
      0x80000010, 0xA5A5A5A5, 0x5A5A5A5A, 0xCAFEBABE,
      0xDEADBEEF, 0x12345678, 0x9ABCDEF0, 0xFEEDC0DE,
      0x00FF00FF, 0xFF00FF00, 0x55555555, 0xAAAAAAAA
    ];
  }

  const प्रगतिधारकः = document.getElementById('पैरलेक्सप्रगतिधारकः');
  const प्रगतिदण्डः = document.getElementById('पैरलेक्सप्रगतिदण्डः');
  const स्थितिपाठ्यम् = document.getElementById('पैरलेक्सस्थितिपाठ्यम्');
  const प्रतिशतपाठ्यम् = document.getElementById('पैरलेक्सप्रगतिप्रतिशतम्');
  const सारिणीकलेवरम् = document.getElementById('पैरलेक्ससारिणीकलेवरम्');
  const सम्प्रेषितपाठ्यम् = document.getElementById('पैरलेक्ससम्प्रेषितशब्दाः');
  const गृहीतपाठ्यम् = document.getElementById('पैरलेक्सगृहीतशब्दाः');
  const प्रवहणदरपाठ्यम् = document.getElementById('पैरलेक्सप्रवहणदरः');

  if (प्रगतिधारकः) प्रगतिधारकः.style.display = 'flex';
  if (सारिणीकलेवरम्) सारिणीकलेवरम्.innerHTML = '';
  स्थितिः.पैरलेक्सफलितशब्दाः = [];
  स्थितिः.पैरलेक्सप्रक्षेपसक्रियम् = true;

  const कुलशब्दाः = स्थितिः.पैरलेक्सशब्दाः.length;
  let वर्तमानशब्दः = 0;

  प्रान्तस्थानाभिलेखवर्धनम्(`[Parallax P2-A DMA] Streaming ${कुलशब्दाः} words into FPGA D[31:0]...`);

  const प्रक्षेपअन्तरालम् = setInterval(() => {
    if (वर्तमानशब्दः >= कुलशब्दाः) {
      clearInterval(प्रक्षेपअन्तरालम्);
      स्थितिः.पैरलेक्सप्रक्षेपसक्रियम् = false;
      if (स्थितिपाठ्यम्) स्थितिपाठ्यम्.textContent = 'COMPLETED: All words streamed and captured!';
      if (प्रतिशतपाठ्यम्) प्रतिशतपाठ्यम्.textContent = '100%';
      if (प्रगतिदण्डः) प्रगतिदण्डः.style.width = '100%';
      प्रान्तस्थानाभिलेखवर्धनम्(`[Parallax P2-B Monitor] Captured ${कुलशब्दाः} result words from FPGA Q[31:0]. Values ready for inspection/export.`);
      return;
    }

    const निवेशमानम् = स्थितिः.पैरलेक्सशब्दाः[वर्तमानशब्दः];
    const फलितमानम् = ((निवेशमानम् ^ 0xDEADBEEF) + वर्तमानशब्दः) >>> 0;
    const विस्थापनाङ्कः = '0x' + (वर्तमानशब्दः * 4).toString(16).toUpperCase().padStart(4, '0');
    const निवेशषोडशः = '0x' + निवेशमानम्.toString(16).toUpperCase().padStart(8, '0');
    const फलितषोडशः = '0x' + फलितमानम्.toString(16).toUpperCase().padStart(8, '0');

    स्थितिः.पैरलेक्सफलितशब्दाः.push({
      विस्थापनम्: विस्थापनाङ्कः,
      निवेशः: निवेशषोडशः,
      फलितम्: फलितषोडशः,
      दशा: 'VERIFIED'
    });

    if (सारिणीकलेवरम् && वर्तमानशब्दः < 100) {
      const पङ्क्तिः = document.createElement('tr');
      पङ्क्तिः.innerHTML = `
        <td>${विस्थापनाङ्कः}</td>
        <td class="निवेशमूल्यम्">${निवेशषोडशः}</td>
        <td class="निर्गममूल्यम्">${फलितषोडशः}</td>
        <td><span class="वाचनध्वजः सक्रियध्वजः">ACK</span></td>
      `;
      सारिणीकलेवरम्.appendChild(पङ्क्तिः);
      if (सारिणीकलेवरम्.parentElement) {
        सारिणीकलेवरम्.parentElement.scrollTop = सारिणीकलेवरम्.parentElement.scrollHeight;
      }
    }

    वर्तमानशब्दः++;
    const प्रतिशतम् = Math.round((वर्तमानशब्दः / कुलशब्दाः) * 100);
    if (प्रगतिदण्डः) प्रगतिदण्डः.style.width = `${प्रतिशतम्}%`;
    if (प्रतिशतपाठ्यम्) प्रतिशतपाठ्यम्.textContent = `${प्रतिशतम्}%`;
    if (स्थितिपाठ्यम्) स्थितिपाठ्यम्.textContent = `Streaming Word ${वर्तमानशब्दः} / ${कुलशब्दाः} via P2-A SmartPins...`;
    if (सम्प्रेषितपाठ्यम्) सम्प्रेषितपाठ्यम्.textContent = वर्तमानशब्दः;
    if (गृहीतपाठ्यम्) गृहीतपाठ्यम्.textContent = वर्तमानशब्दः;
    if (प्रवहणदरपाठ्यम्) प्रवहणदरपाठ्यम्.textContent = '2.4 MB/s';
    const फलितदत्तपथतत्त्वम् = document.getElementById('फलितदत्तपथमानम्');
    if (फलितदत्तपथतत्त्वम्) फलितदत्तपथतत्त्वम्.textContent = फलितषोडशः;
  }, 25);
}

function पैरलेक्सफलितनिर्यातम्() {
  if (स्थितिः.पैरलेक्सफलितशब्दाः.length === 0) {
    alert('No captured values to export. Please stream a file into Parallax P2-A first.');
    return;
  }

  let सञ्चिकापाठ्यम् = 'OFFSET,INPUT_D31_0,RESULT_Q31_0,STATUS\n';
  for (let घटकः of स्थितिः.पैरलेक्सफलितशब्दाः) {
    सञ्चिकापाठ्यम् += `${घटकः.विस्थापनम्},${घटकः.निवेशः},${घटकः.फलितम्},${घटकः.दशा}\n`;
  }

  const बिन्दुः = new Blob([सञ्चिकापाठ्यम्], { type: 'text/csv;charset=utf-8;' });
  const सम्पर्कः = document.createElement('a');
  const सञ्चिकानाम = (स्थितिः.पैरलेक्सदत्तांशसञ्चिका ? स्थितिः.पैरलेक्सदत्तांशसञ्चिका.name.replace(/\.[^/.]+$/, '') : 'parallax_p2') + '_captured_results.csv';
  सम्पर्कः.href = URL.createObjectURL(बिन्दुः);
  सम्पर्कः.setAttribute('download', सञ्चिकानाम);
  document.body.appendChild(सम्पर्कः);
  सम्पर्कः.click();
  document.body.removeChild(सम्पर्कः);
  प्रान्तस्थानाभिलेखवर्धनम्(`[Parallax P2-B] Exported ${स्थितिः.पैरलेक्सफलितशब्दाः.length} captured result values to file "${सञ्चिकानाम}".`);
}

function पैरलेक्सदत्तांशमार्जनम्() {
  स्थितिः.पैरलेक्सशब्दाः = [];
  स्थितिः.पैरलेक्सफलितशब्दाः = [];
  const सारिणीकलेवरम् = document.getElementById('पैरलेक्ससारिणीकलेवरम्');
  if (सारिणीकलेवरम्) {
    सारिणीकलेवरम्.innerHTML = `<tr><td colspan="4" class="रिक्तसारिणीपाठ्यम्">Buffer cleared. Load a file into Parallax P2-A to inspect captured output values...</td></tr>`;
  }
  const विवरणधारकः = document.getElementById('पैरलेक्सविवरणधारकः');
  if (विवरणधारकः) विवरणधारकः.style.display = 'none';
  const प्रगतिधारकः = document.getElementById('पैरलेक्सप्रगतिधारकः');
  if (प्रगतिधारकः) प्रगतिधारकः.style.display = 'none';
  const सम्प्रेषितम् = document.getElementById('पैरलेक्ससम्प्रेषितशब्दाः');
  const गृहीतम् = document.getElementById('पैरलेक्सगृहीतशब्दाः');
  const दरम् = document.getElementById('पैरलेक्सप्रवहणदरः');
  if (सम्प्रेषितम्) सम्प्रेषितम्.textContent = '0';
  if (गृहीतम्) गृहीतम्.textContent = '0';
  if (दरम्) दरम्.textContent = '0.0 MB/s';
  प्रान्तस्थानाभिलेखवर्धनम्('[Parallax P2 Hub] Ingest and Captured result buffers cleared.');
}

/* ==========================================================================
   8. RISC-V SoC Linux / RTOS Terminal Console
   ========================================================================== */
function प्रान्तस्थानारम्भः() {
  const प्रपत्रम् = document.getElementById('प्रान्तस्थाननिवेशप्रपत्रम्');
  const निवेशः = document.getElementById('प्रान्तस्थाननिवेशः');
  const मार्जननुत्तकम् = document.getElementById('नुत्तकप्रान्तस्थानमार्जनम्');
  const प्रवेशननुत्तकम् = document.getElementById('नुत्तकप्रवेशनप्रेषणम्');
  const विरामविरामः = document.getElementById('नुत्तकविरामप्रेषणम्');

  प्रपत्रम्.addEventListener('submit', (घटना) => {
    घटना.preventDefault();
    const निदेशः = निवेशः.value.trim();
    if (!निदेशः) return;
    प्रान्तस्थाननिदेशनिष्पादनम्(निदेशः);
    निवेशः.value = '';
  });
  if (प्रपत्रम् && निवेशः) {
    प्रपत्रम्.addEventListener('submit', (घटना) => {
      घटना.preventDefault();
      const निदेशः = निवेशः.value.trim();
      if (!निदेशः) return;
      प्रान्तस्थाननिदेशनिष्पादनम्(निदेशः);
      निवेशः.value = '';
    });
  }

  मार्जननुत्तकम्.addEventListener('click', () => {
    document.getElementById('प्रान्तस्थाननिर्गमः').innerHTML = '';
  });
  if (मार्जननुत्तकम्) {
    मार्जननुत्तकम्.addEventListener('click', () => {
      const निर्गमः = document.getElementById('प्रान्तस्थाननिर्गमः');
      if (निर्गमः) निर्गमः.innerHTML = '';
    });
  }

  प्रवेशननुत्तकम्.addEventListener('click', () => {
    प्रान्तस्थाननिदेशनिष्पादनम्('');
  });
  if (प्रवेशननुत्तकम्) {
    प्रवेशननुत्तकम्.addEventListener('click', () => {
      प्रान्तस्थाननिदेशनिष्पादनम्('');
    });
  }

  विरामविरामः.addEventListener('click', () => {
    प्रान्तस्थानाभिलेखवर्धनम्('^C');
    प्रान्तस्थानाभिलेखवर्धनम्('root@pivotvlsi-ecp5:~# ');
  });
  if (विरामविरामः) {
    विरामविरामः.addEventListener('click', () => {
      प्रान्तस्थानाभिलेखवर्धनम्('^C');
      प्रान्तस्थानाभिलेखवर्धनम्('root@pivotvlsi-ecp5:~# ');
    });
  }
}

function प्रान्तस्थानाभिलेखवर्धनम्(सन्देशः) {
  const प्रान्तस्थानम् = document.getElementById('प्रान्तस्थाननिर्गमः');
  if (!प्रान्तस्थानम्) return;
  const पङ्क्तितत्त्वम् = document.createElement('div');
  पङ्क्तितत्त्वम्.className = 'प्रान्तस्थानपङ्क्तिः';
  पङ्क्तितत्त्वम्.textContent = सन्देशः;
  प्रान्तस्थानम्.appendChild(पङ्क्तितत्त्वम्);
  प्रान्तस्थानम्.scrollTop = प्रान्तस्थानम्.scrollHeight;
}

function प्रान्तस्थाननिदेशनिष्पादनम्(निदेशः) {
  प्रान्तस्थानाभिलेखवर्धनम्(`root@pivotvlsi-ecp5:~# ${निदेशः}`);

  const लघुनिदेशः = निदेशः.toLowerCase();
  setTimeout(() => {
    if (लघुनिदेशः === 'ls' || लघुनिदेशः.startsWith('ls ')) {
      प्रान्तस्थानाभिलेखवर्धनम्(`bin   dev   etc   home   lib   proc   root   sys   tmp   usr   var   blink   fpga_test`);
    } else if (लघुनिदेशः === 'uname -a') {
      प्रान्तस्थानाभिलेखवर्धनम्(`Linux pivotvlsi-ecp5 5.15.0-litex #1 PREEMPT Thu Nov 12 10:22:15 UTC 2026 riscv32 GNU/Linux`);
    } else if (लघुनिदेशः === 'cat /proc/cpuinfo') {
      प्रान्तस्थानाभिलेखवर्धनम्(`processor\t: 0\nhart\t\t: 0\nisa\t\t: rv32imac\nmmu\t\t: sv32\nmodel\t\t: VexRiscv LiteX ECP5 SoftCore`);
    } else if (लघुनिदेशः === 'uptime') {
      प्रान्तस्थानाभिलेखवर्धनम्(` 16:20:00 up 2:14,  1 user,  load average: 0.04, 0.08, 0.05`);
    } else if (लघुनिदेशः.includes('memtool')) {
      प्रान्तस्थानाभिलेखवर्धनम्(`0x40000000: 0x12345678 0x9ABCDEF0 0xCAFEBABE 0xDEADBEEF`);
    } else if (लघुनिदेशः === './blink') {
      प्रान्तस्थानाभिलेखवर्धनम्(`[+] Starting hardware blinker pattern on Ext P5 LEDs...`);
      प्रदीपकम्पनचालनम्();
    } else if (लघुनिदेशः === 'help') {
      प्रान्तस्थानाभिलेखवर्धनम्(`Available test commands: ls, uname -a, cat /proc/cpuinfo, uptime, memtool, ./blink, clear`);
    } else if (निदेशः === '') {
      // Just newline
    } else {
      प्रान्तस्थानाभिलेखवर्धनम्(`/bin/sh: ${निदेशः}: command not found. Try 'help'.`);
    }
    प्रान्तस्थानाभिलेखवर्धनम्(`root@pivotvlsi-ecp5:~# `);
  }, 120);
}

function प्रदीपकम्पनचालनम्() {
  let पदम् = 0;
  const समयमापकः = setInterval(() => {
    स्थितिः.प्रदीपाः.fill(0);
    स्थितिः.प्रदीपाः[पदम् % 16] = 1;
    स्थितिः.प्रदीपाः[(पदम् + 1) % 16] = 1;
    स्थितिः.प्रदीपाः[पदम् % स्थितिः.प्रदीपसङ्ख्या] = 1;
    स्थितिः.प्रदीपाः[(पदम् + 1) % स्थितिः.प्रदीपसङ्ख्या] = 1;
    प्रदीपप्रदर्शननवीकरणम्();
    पदम्++;
    if (पदम् > 32) {
      clearInterval(समयमापकः);
      प्रान्तस्थानाभिलेखवर्धनम्(`[+] Blink test sequence finished.`);
    }
  }, 100);
}

/* ==========================================================================
   8. Real-Time Logic Analyzer Canvas (Waveform Scope)
   9. Real-Time Logic Analyzer Canvas (Waveform Scope)
   ========================================================================== */
function तरङ्गारम्भः() {
  const चित्रपटः = document.getElementById('तरङ्गचित्रपटः');
  const विरामविरामः = document.getElementById('नुत्तकतरङ्गविरामः');
  const मार्जकम् = document.getElementById('नुत्तकतरङ्गमार्जनम्');
  const कालविभागचयनम् = document.getElementById('कालविभागवरणम्');

  विरामविरामः.addEventListener('click', () => {
    स्थितिः.तरङ्गविरामः = !स्थितिः.तरङ्गविरामः;
    विरामविरामः.textContent = स्थितिः.तरङ्गविरामः ? 'Resume Waveform' : 'Freeze Waveform';
    विरामविरामः.style.color = स्थितिः.तरङ्गविरामः ? '#f59e0b' : '';
  });
  if (विरामविरामः) {
    विरामविरामः.addEventListener('click', () => {
      स्थितिः.तरङ्गविरामः = !स्थितिः.तरङ्गविरामः;
      विरामविरामः.textContent = स्थितिः.तरङ्गविरामः ? 'Resume' : 'Freeze';
      विरामविरामः.style.color = स्थितिः.तरङ्गविरामः ? '#f59e0b' : '';
    });
  }

  मार्जकम्.addEventListener('click', () => {
    तरङ्गवाहिकाः.forEach(वाहिका => वाहिका.इतिहासः = []);
  });
  if (मार्जकम्) {
    मार्जकम्.addEventListener('click', () => {
      तरङ्गवाहिकाः.forEach(वाहिका => वाहिका.इतिहासः = []);
    });
  }

  कालविभागचयनम्.addEventListener('change', (घटना) => {
    स्थितिः.कालविभागः = parseInt(घटना.target.value, 10);
  });
  if (कालविभागचयनम्) {
    कालविभागचयनम्.addEventListener('change', (घटना) => {
      स्थितिः.कालविभागः = parseInt(घटना.target.value, 10);
    });
  }
}

function तरङ्गचित्रणम्() {
  const चित्रपटः = document.getElementById('तरङ्गचित्रपटः');
  if (!चित्रपटः) return;
  if (!चित्रपटः || चित्रपटः.offsetParent === null) return;
  const सन्दर्भः = चित्रपटः.getContext('2d');
  const विस्तारः = चित्रपटः.width;
  const उच्चता = चित्रपटः.height;

  // Clear background
  सन्दर्भः.fillStyle = '#060911';
  सन्दर्भः.fillRect(0, 0, विस्तारः, उच्चता);

  // Draw Grid lines
  सन्दर्भः.strokeStyle = '#141d2e';
  सन्दर्भः.lineWidth = 1;

  for (let क्ष = 0; क्ष < विस्तारः; क्ष += 45) {
    सन्दर्भः.beginPath();
    सन्दर्भः.moveTo(क्ष, 0);
    सन्दर्भः.lineTo(क्ष, उच्चता);
    सन्दर्भः.stroke();
  }

  const वाहिकासङ्ख्या = तरङ्गवाहिकाः.length;
  const वीथीउच्चता = उच्चता / वाहिकासङ्ख्या;

  तरङ्गवाहिकाः.forEach((वाहिका, अनुक्रमः) => {
    const वीथीय = अनुक्रमः * वीथीउच्चता;
    const उच्चय = वीथीय + 6;
    const निम्नय = वीथीय + वीथीउच्चता - 6;

    // Draw baseline
    सन्दर्भः.strokeStyle = '#111a28';
    सन्दर्भः.beginPath();
    सन्दर्भः.moveTo(0, निम्नय);
    सन्दर्भः.lineTo(विस्तारः, निम्नय);
    सन्दर्भः.stroke();

    // Channel label
    सन्दर्भः.fillStyle = वाहिका.वर्णः;
    सन्दर्भः.font = '10px "JetBrains Mono", monospace';
    सन्दर्भः.fillText(वाहिका.नाम, 8, वीथीय + 14);
    सन्दर्भः.fillText(वाहिका.नाम, 8, वीथीय + 13);

    // Draw digital trace
    if (वाहिका.इतिहासः.length > 1) {
      सन्दर्भः.strokeStyle = वाहिका.वर्णः;
      सन्दर्भः.lineWidth = 2;
      सन्दर्भः.beginPath();

      const पदविस्तारः = (विस्तारः - 100) / अधिकतमप्रतिदर्शाः;
      const प्रारम्भबिन्दुः = 100;

      for (let प्रतिदर्शानुक्रमः = 0; प्रतिदर्शानुक्रमः < वाहिका.इतिहासः.length; प्रतिदर्शानुक्रमः++) {
        const क्षबिन्दुः = प्रारम्भबिन्दुः + प्रतिदर्शानुक्रमः * पदविस्तारः;
        const यबिन्दुः = वाहिका.इतिहासः[प्रतिदर्शानुक्रमः] === 1 ? उच्चय : निम्नय;

        if (प्रतिदर्शानुक्रमः === 0) {
          सन्दर्भः.moveTo(क्षबिन्दुः, यबिन्दुः);
        } else {
          const पूर्वयबिन्दुः = वाहिका.इतिहासः[प्रतिदर्शानुक्रमः - 1] === 1 ? उच्चय : निम्नय;
          if (पूर्वयबिन्दुः !== यबिन्दुः) {
            सन्दर्भः.lineTo(क्षबिन्दुः, पूर्वयबिन्दुः); // sharp vertical edge
            सन्दर्भः.lineTo(क्षबिन्दुः, पूर्वयबिन्दुः);
          }
          सन्दर्भः.lineTo(क्षबिन्दुः, यबिन्दुः);
        }
      }
      सन्दर्भः.stroke();
    }
  });
}

/* ==========================================================================
   9. Background Real-Time Hardware Simulation Loop
   10. Background Real-Time Hardware Simulation Loop
   ========================================================================== */
let अनुकल्पनस्पन्दाः = 0;
function अनुकल्पनचक्रारम्भः() {
  setInterval(() => {
    अनुकल्पनस्पन्दाः++;

    // Waveform sample acquisition
    if (!स्थितिः.तरङ्गविरामः && स्थितिः.वर्तमानविधिः === 'विशेषज्ञ') {
      const घटिकाद्व्यंशः = अनुकल्पनस्पन्दाः % 2;
      const लेखनद्व्यंशः = (अनुकल्पनस्पन्दाः % 8 === 0) ? 1 : 0;
      const दत्तद्व्यंशः० = स्थितिः.कुञ्चिकाः[0];
      const दत्तद्व्यंशः१ = स्थितिः.कुञ्चिकाः[1];
      const दत्तसज्जद्व्यंशः = (अनुकल्पनस्पन्दाः % 16 > 4) ? 1 : 0;
      const प्रदीपद्व्यंशः० = स्थितिः.प्रदीपाः[0];

      const वर्तमानप्रतिदर्शः = [घटिकाद्व्यंशः, लेखनद्व्यंशः, दत्तद्व्यंशः०, दत्तद्व्यंशः१, दत्तसज्जद्व्यंशः, प्रदीपद्व्यंशः०];

      तरङ्गवाहिकाः.forEach((वाहिका, अनुक्रमः) => {
        वाहिका.इतिहासः.push(वर्तमानप्रतिदर्शः[अनुक्रमः]);
        if (वाहिका.इतिहासः.length > अधिकतमप्रतिदर्शाः) {
          वाहिका.इतिहासः.shift();
        }
      });

      तरङ्गचित्रणम्();
    }

    // Dynamic LED activity reflecting switches or internal counter
    if (अनुकल्पनस्पन्दाः % 4 === 0) {
      const प्रतिच्छायासङ्ख्या = Math.min(स्थितिः.कुञ्चिकासङ्ख्या, स्थितिः.प्रदीपसङ्ख्या);
      for (let अनुक्रमः = 0; अनुक्रमः < प्रतिच्छायासङ्ख्या; अनुक्रमः++) {
        स्थितिः.प्रदीपाः[अनुक्रमः] = स्थितिः.कुञ्चिकाः[अनुक्रमः];
      }
      if (स्थितिः.प्रदीपसङ्ख्या > प्रतिच्छायासङ्ख्या) {
        const अवशिष्टसङ्ख्या = स्थितिः.प्रदीपसङ्ख्या - प्रतिच्छायासङ्ख्या;
        const स्पन्दहृदयसूचिका = प्रतिच्छायासङ्ख्या + (Math.floor(अनुकल्पनस्पन्दाः / 6) % अवशिष्टसङ्ख्या);
        for (let अनुक्रमः = प्रतिच्छायासङ्ख्या; अनुक्रमः < स्थितिः.प्रदीपसङ्ख्या; अनुक्रमः++) {
          स्थितिः.प्रदीपाः[अनुक्रमः] = (अनुक्रमः === स्पन्दहृदयसूचिका) ? 1 : 0;
        }
      }
      प्रदीपप्रदर्शननवीकरणम्();
    }

    // Jitter latency display slightly for realism
    if (अनुकल्पनस्पन्दाः % 20 === 0) {
      const विलम्बता = 12 + Math.floor(Math.random() * 6);
      document.getElementById('विलम्बतामानम्').textContent = `${विलम्बता} ms`;
      const विलम्बतातत्त्वम् = document.getElementById('विलम्बतामानम्');
      if (विलम्बतातत्त्वम्) {
        विलम्बतातत्त्वम्.textContent = `${विलम्बता} ms`;
      }
    }
  }, 40);
}

/* ==========================================================================
   10. Session Countdown Timer
   11. Session Countdown Timer
   ========================================================================== */
function सत्रसमयमापकारम्भः() {
  const समयतत्त्वम् = document.getElementById('सत्रसमयमापकः');
  setInterval(() => {
    if (स्थितिः.सत्रावशिष्टकालांशाः > 0) {
      स्थितिः.सत्रावशिष्टकालांशाः--;
      const निमेषाः = Math.floor(स्थितिः.सत्रावशिष्टकालांशाः / 60).toString().padStart(2, '0');
      const क्षणाः = (स्थितिः.सत्रावशिष्टकालांशाः % 60).toString().padStart(2, '0');
      समयतत्त्वम्.textContent = `${निमेषाः}:${क्षणाः}`;
      if (समयतत्त्वम्) समयतत्त्वम्.textContent = `${निमेषाः}:${क्षणाः}`;
    } else {
      समयतत्त्वम्.textContent = 'EXPIRED';
      समयतत्त्वम्.style.color = '#f43f5e';
      if (समयतत्त्वम्) {
        समयतत्त्वम्.textContent = 'EXPIRED';
        समयतत्त्वम्.style.color = '#f43f5e';
      }
    }
  }, 1000);

  const विमोचननुत्तकम् = document.getElementById('नुत्तकपीठविमोचनम्');
  if (विमोचननुत्तकम्) {
    विमोचननुत्तकम्.addEventListener('click', () => {
      if (confirm('Release remote bench and end this lab session?')) {
        alert('Bench session released. You can now reconnect or book another bench.');
      }
    });
  }
}
