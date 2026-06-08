document.addEventListener('DOMContentLoaded', function () {
     const dateInput = document.getElementById('inputDate');
     const sesiSelect = document.getElementById('sesiPts');
     const jamSelect = document.getElementById('jamMapel');
     const infoText = document.getElementById('infoText');
     const btnFill = document.getElementById('btnFill');

     // Set default tanggal ke hari ini
     dateInput.valueAsDate = new Date();

     // --- LOGIKA TAMPILAN INFORMASI (POPUP) ---
     function updateInfo() {
          const sesiPts = sesiSelect.value;
          const jamMapel = jamSelect.value;

          let startStr = "", endStr = "", limitStr = "";

          if (sesiPts === '1') {
               // === SESI 1 ===
               if (jamMapel === 'single') {
                    startStr = "07.30"; endStr = "09.45"; limitStr = "120"; // 09.30 + 15m
               } else if (jamMapel === '1') {
                    startStr = "07.30"; endStr = "08.45"; limitStr = "60";  // 08.30 + 15m
               } else {
                    startStr = "08.30"; endStr = "09.45"; limitStr = "60";  // 09.30 + 15m
               }
          } else if (sesiPts === '2') {
               // === SESI 2 ===
               if (jamMapel === 'single') {
                    startStr = "09.45"; endStr = "12.00"; limitStr = "120"; // 11.45 + 15m
               } else if (jamMapel === '1') {
                    startStr = "09.45"; endStr = "11.00"; limitStr = "60";  // 10.45 + 15m
               } else {
                    startStr = "10.45"; endStr = "12.00"; limitStr = "60";  // 11.45 + 15m
               }
          } else if (sesiPts === '3') {
               // === SESI 3 ===
               if (jamMapel === 'single') {
                    startStr = "12.30"; endStr = "14.45"; limitStr = "120"; // 14.30 + 15m
               } else if (jamMapel === '1') {
                    startStr = "12.30"; endStr = "13.45"; limitStr = "60";  // 13.30 + 15m
               } else {
                    startStr = "13.30"; endStr = "14.45"; limitStr = "60";  // 14.30 + 15m
               }
          }

          infoText.textContent = `${startStr} - ${endStr} (${limitStr} mnt)`;
     }

     sesiSelect.addEventListener('change', updateInfo);
     jamSelect.addEventListener('change', updateInfo);
     updateInfo();

     // --- EKSEKUSI ---
     btnFill.addEventListener('click', async () => {
          const sesiPts = sesiSelect.value;
          const jamMapel = jamSelect.value;
          const tanggal = dateInput.value;

          if (!tanggal) {
               alert("Mohon isi tanggal ujian terlebih dahulu!");
               return;
          }

          let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

          chrome.scripting.executeScript({
               target: { tabId: tab.id },
               func: fillMoodleForm,
               args: [sesiPts, jamMapel, tanggal]
          });
     });
});

// --- FUNGSI INJECTED ---
function fillMoodleForm(sesiPts, jamMapel, dateString) {
     const [yearStr, monthStr, dayStr] = dateString.split('-');
     const yearVal = parseInt(yearStr);
     const monthVal = parseInt(monthStr);
     const dayVal = parseInt(dayStr);

     // 1. Definisikan Waktu (Jam Mulai & Durasi)
     let startHour, startMinute, durationMinutes;
     const BUFFER_MINUTES = 15;

     if (sesiPts === '1') {
          if (jamMapel === 'single') {
               startHour = 7; startMinute = 30; durationMinutes = 120;
          } else if (jamMapel === '1') {
               startHour = 7; startMinute = 30; durationMinutes = 60;
          } else if (jamMapel === '2') {
               startHour = 8; startMinute = 30; durationMinutes = 60;
          }
     } else if (sesiPts === '2') {
          if (jamMapel === 'single') {
               startHour = 9; startMinute = 45; durationMinutes = 120;
          } else if (jamMapel === '1') {
               startHour = 9; startMinute = 45; durationMinutes = 60;
          } else if (jamMapel === '2') {
               startHour = 10; startMinute = 45; durationMinutes = 60;
          }
     } else if (sesiPts === '3') {
          if (jamMapel === 'single') {
               startHour = 12; startMinute = 30; durationMinutes = 120;
          } else if (jamMapel === '1') {
               startHour = 12; startMinute = 30; durationMinutes = 60;
          } else if (jamMapel === '2') {
               startHour = 13; startMinute = 30; durationMinutes = 60;
          }
     }

     // 2. Helper Functions
     const setSelect = (id, value) => {
          const el = document.getElementById(id);
          if (el) {
               el.value = value;
               el.dispatchEvent(new Event('change', { bubbles: true }));
          }
     };

     const checkEnable = (id) => {
          const el = document.getElementById(id);
          if (el && !el.checked) {
               el.click();
          }
     };

     // 3. Eksekusi Pengisian Form

     // --- PRE-FILL: NAME ---
     const nameInput = document.getElementById('id_name');
     if (nameInput) {
          nameInput.value = "Soal Ujian";
          nameInput.dispatchEvent(new Event('input', { bubbles: true }));
          nameInput.dispatchEvent(new Event('change', { bubbles: true }));
     }

     // --- A: TIME OPEN ---
     checkEnable('id_timeopen_enabled');
     setSelect('id_timeopen_day', dayVal);
     setSelect('id_timeopen_month', monthVal);
     setSelect('id_timeopen_year', yearVal);
     setSelect('id_timeopen_hour', startHour);
     setSelect('id_timeopen_minute', startMinute);

     // --- B: TIME CLOSE ---
     let closeTime = new Date(yearVal, monthVal - 1, dayVal, startHour, startMinute);
     closeTime.setMinutes(closeTime.getMinutes() + durationMinutes + BUFFER_MINUTES);

     checkEnable('id_timeclose_enabled');
     setSelect('id_timeclose_day', closeTime.getDate());
     setSelect('id_timeclose_month', closeTime.getMonth() + 1);
     setSelect('id_timeclose_year', closeTime.getFullYear());
     setSelect('id_timeclose_hour', closeTime.getHours());
     setSelect('id_timeclose_minute', closeTime.getMinutes());

     // --- C: TIME LIMIT ---
     checkEnable('id_timelimit_enabled');
     const limitNum = document.getElementById('id_timelimit_number');
     if (limitNum) {
          limitNum.value = durationMinutes; // Disesuaikan dengan pilihan
          limitNum.dispatchEvent(new Event('input', { bubbles: true }));
          limitNum.dispatchEvent(new Event('change', { bubbles: true }));
     }
     const unitSelect = document.getElementById('id_timelimit_timeunit');
     if (unitSelect) {
          unitSelect.value = '60'; // Menit
          unitSelect.dispatchEvent(new Event('change', { bubbles: true }));
     }

     // --- D: ATTEMPTS ALLOWED ---
     setSelect('id_attempts', '1');

     // --- E: LAYOUT - NEW PAGE ---
     setSelect('id_questionsperpage', '1');

     // --- F: REVIEW OPTIONS ---
     // Uncheck all review options except "The attempt"
     const reviewCheckboxes = [
          'id_correctnessduring', 'id_maxmarksduring', 'id_marksduring',
          'id_specificfeedbackduring', 'id_generalfeedbackduring', 'id_rightanswerduring',
          'id_correctnessimmediately', 'id_maxmarksimmediately', 'id_marksimmediately',
          'id_specificfeedbackimmediately', 'id_generalfeedbackimmediately', 'id_rightanswerimmediately',
          'id_overallfeedbackimmediately', 'id_correctnessopen', 'id_maxmarksopen',
          'id_marksopen', 'id_specificfeedbackopen', 'id_generalfeedbackopen',
          'id_rightansweropen', 'id_overallfeedbackopen', 'id_correctnessclosed',
          'id_maxmarksclosed', 'id_marksclosed', 'id_specificfeedbackclosed',
          'id_generalfeedbackclosed', 'id_rightanswerclosed', 'id_overallfeedbackclosed'
     ];
     
     reviewCheckboxes.forEach(id => {
          const checkbox = document.getElementById(id);
          if (checkbox && checkbox.checked && !checkbox.disabled) {
               checkbox.click();
          }
     });

     // --- G: AUTO SAVE ---
     const saveButton = document.getElementById('id_submitbutton');
     if (saveButton) {
          saveButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => { saveButton.click(); }, 500);
     } else {
          alert("Waktu diisi, tapi tombol Save tidak ditemukan.");
     }
}