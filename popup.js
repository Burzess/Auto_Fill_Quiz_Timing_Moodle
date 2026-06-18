document.addEventListener('DOMContentLoaded', function () {
     const dateInput = document.getElementById('inputDate');
     const sesiSelect = document.getElementById('sesiPts');
     const jamSelect = document.getElementById('jamMapel');
     const infoText = document.getElementById('infoText');
     const btnFill = document.getElementById('btnFill');

     const remidiContainer = document.getElementById('remidiContainer');
     const remidiDisplayArea = document.getElementById('remidiDisplayArea');
     const remidiSetupArea = document.getElementById('remidiSetupArea');
     const remidiDisplay = document.getElementById('remidiDisplay');
     const btnRubahRemidi = document.getElementById('btnRubahRemidi');
     const btnSimpanRemidi = document.getElementById('btnSimpanRemidi');
     const btnBatalRemidi = document.getElementById('btnBatalRemidi');
     const remidiStart = document.getElementById('remidiStart');
     const remidiEnd = document.getElementById('remidiEnd');

     const labelDate = document.getElementById('labelDate');
     const labelJam = document.getElementById('labelJam');

     let remidiConfig = null;

     chrome.storage.local.get(['remidiConfig'], function(result) {
          if (result.remidiConfig) {
               remidiConfig = result.remidiConfig;
               updateRemidiDisplay();
          }
     });

     function updateRemidiDisplay() {
          if (remidiConfig) {
               const startD = new Date(remidiConfig.start);
               const endD = new Date(remidiConfig.end);
               remidiDisplay.innerHTML = `Mulai: ${startD.toLocaleString('id-ID', {dateStyle:'medium', timeStyle:'short'})}<br>Selesai: ${endD.toLocaleString('id-ID', {dateStyle:'medium', timeStyle:'short'})}`;
               remidiStart.value = remidiConfig.start;
               remidiEnd.value = remidiConfig.end;
               btnBatalRemidi.style.display = 'inline-block';
          } else {
               remidiDisplay.innerHTML = 'Belum diatur';
               btnBatalRemidi.style.display = 'none';
          }
     }

     btnRubahRemidi.addEventListener('click', () => {
          remidiDisplayArea.style.display = 'none';
          remidiSetupArea.style.display = 'block';
     });

     btnBatalRemidi.addEventListener('click', () => {
          remidiDisplayArea.style.display = 'block';
          remidiSetupArea.style.display = 'none';
     });

     btnSimpanRemidi.addEventListener('click', () => {
          if (!remidiStart.value || !remidiEnd.value) {
               alert("Mohon isi waktu mulai dan selesai remidi!");
               return;
          }
          remidiConfig = {
               start: remidiStart.value,
               end: remidiEnd.value
          };
          chrome.storage.local.set({ remidiConfig: remidiConfig }, () => {
               updateRemidiDisplay();
               remidiDisplayArea.style.display = 'block';
               remidiSetupArea.style.display = 'none';
               updateInfo();
          });
     });

     // Set default tanggal ke hari ini
     dateInput.valueAsDate = new Date();

     // --- LOGIKA TAMPILAN INFORMASI (POPUP) ---
     function updateInfo() {
          const sesiPts = sesiSelect.value;
          const jamMapel = jamSelect.value;

          let startStr = "", endStr = "", limitStr = "60"; // Default limit selalu 60 menit

          const isRemidi = (sesiPts === 'remidi');
          
          labelDate.style.display = isRemidi ? 'none' : 'block';
          dateInput.style.display = isRemidi ? 'none' : 'block';
          labelJam.style.display = isRemidi ? 'none' : 'block';
          jamSelect.style.display = isRemidi ? 'none' : 'block';
          remidiContainer.style.display = isRemidi ? 'block' : 'none';

          if (isRemidi) {
               if (remidiConfig) {
                    remidiDisplayArea.style.display = 'block';
                    remidiSetupArea.style.display = 'none';
                    const s = new Date(remidiConfig.start);
                    const e = new Date(remidiConfig.end);
                    startStr = s.toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'}).replace('.', ':');
                    endStr = e.toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'}).replace('.', ':');
               } else {
                    remidiDisplayArea.style.display = 'none';
                    remidiSetupArea.style.display = 'block';
                    startStr = "-";
                    endStr = "-";
               }
          } else if (sesiPts === '1') {
               // === SESI 1 ===
               if (jamMapel === 'single') {
                    startStr = "07.30"; endStr = "09.45";
               } else if (jamMapel === '1') {
                    startStr = "07.30"; endStr = "08.45";
               } else {
                    startStr = "08.30"; endStr = "09.45";
               }
          } else if (sesiPts === '2') {
               // === SESI 2 ===
               if (jamMapel === 'single') {
                    startStr = "09.45"; endStr = "12.00";
               } else if (jamMapel === '1') {
                    startStr = "09.45"; endStr = "11.00";
               } else {
                    startStr = "10.45"; endStr = "12.00";
               }
          } else if (sesiPts === '3') {
               // === SESI 3 ===
               if (jamMapel === 'single') {
                    startStr = "12.30"; endStr = "14.45";
               } else if (jamMapel === '1') {
                    startStr = "12.30"; endStr = "13.45";
               } else {
                    startStr = "13.30"; endStr = "14.45";
               }
          }

          infoText.textContent = `${startStr} - ${endStr} (${limitStr} mnt limit)`;
     }

     sesiSelect.addEventListener('change', updateInfo);
     jamSelect.addEventListener('change', updateInfo);
     updateInfo();

     // --- EKSEKUSI ---
     btnFill.addEventListener('click', async () => {
          const sesiPts = sesiSelect.value;
          const jamMapel = jamSelect.value;
          const tanggal = dateInput.value;

          if (sesiPts !== 'remidi' && !tanggal) {
               alert("Mohon isi tanggal ujian terlebih dahulu!");
               return;
          }

          if (sesiPts === 'remidi' && !remidiConfig) {
               alert("Mohon simpan setup remidi terlebih dahulu!");
               return;
          }

          let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

          chrome.scripting.executeScript({
               target: { tabId: tab.id },
               func: fillMoodleForm,
               args: [sesiPts, jamMapel, tanggal, remidiConfig]
          });
     });
});

// --- FUNGSI INJECTED ---
function fillMoodleForm(sesiPts, jamMapel, dateString, remidiConfig) {
     let yearVal, monthVal, dayVal;
     if (dateString) {
          const [yearStr, monthStr, dayStr] = dateString.split('-');
          yearVal = parseInt(yearStr);
          monthVal = parseInt(monthStr);
          dayVal = parseInt(dayStr);
     }

     // 1. Definisikan Waktu (Jam Mulai, Blok Waktu Jadwal, & Waktu Pengerjaan)
     let startHour, startMinute, blockMinutes;
     const limitMinutes = 60; // WAKTU PENGERJAAN SELALU 1 JAM (60 MENIT)
     let BUFFER_MINUTES = 15;

     let customStart, customEnd;

     if (sesiPts === 'remidi') {
          customStart = new Date(remidiConfig.start);
          customEnd = new Date(remidiConfig.end);
          BUFFER_MINUTES = 0;
     } else if (sesiPts === '1') {
          if (jamMapel === 'single') {
               startHour = 7; startMinute = 30; blockMinutes = 120;
          } else if (jamMapel === '1') {
               startHour = 7; startMinute = 30; blockMinutes = 60;
          } else if (jamMapel === '2') {
               startHour = 8; startMinute = 30; blockMinutes = 60;
          }
     } else if (sesiPts === '2') {
          if (jamMapel === 'single') {
               startHour = 9; startMinute = 45; blockMinutes = 120;
          } else if (jamMapel === '1') {
               startHour = 9; startMinute = 45; blockMinutes = 60;
          } else if (jamMapel === '2') {
               startHour = 10; startMinute = 45; blockMinutes = 60;
          }
     } else if (sesiPts === '3') {
          if (jamMapel === 'single') {
               startHour = 12; startMinute = 30; blockMinutes = 120;
          } else if (jamMapel === '1') {
               startHour = 12; startMinute = 30; blockMinutes = 60;
          } else if (jamMapel === '2') {
               startHour = 13; startMinute = 30; blockMinutes = 60;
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
     if (sesiPts !== 'remidi') {
          const nameInput = document.getElementById('id_name');
          if (nameInput) {
               nameInput.value = "Soal Quiz";
               nameInput.dispatchEvent(new Event('input', { bubbles: true }));
               nameInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
     }

     // --- A: TIME OPEN ---
     checkEnable('id_timeopen_enabled');
     if (sesiPts === 'remidi') {
          setSelect('id_timeopen_day', customStart.getDate());
          setSelect('id_timeopen_month', customStart.getMonth() + 1);
          setSelect('id_timeopen_year', customStart.getFullYear());
          setSelect('id_timeopen_hour', customStart.getHours());
          setSelect('id_timeopen_minute', customStart.getMinutes());
     } else {
          setSelect('id_timeopen_day', dayVal);
          setSelect('id_timeopen_month', monthVal);
          setSelect('id_timeopen_year', yearVal);
          setSelect('id_timeopen_hour', startHour);
          setSelect('id_timeopen_minute', startMinute);
     }

     // --- B: TIME CLOSE (Menggunakan blok jadwal + buffer) ---
     checkEnable('id_timeclose_enabled');
     if (sesiPts === 'remidi') {
          setSelect('id_timeclose_day', customEnd.getDate());
          setSelect('id_timeclose_month', customEnd.getMonth() + 1);
          setSelect('id_timeclose_year', customEnd.getFullYear());
          setSelect('id_timeclose_hour', customEnd.getHours());
          setSelect('id_timeclose_minute', customEnd.getMinutes());
     } else {
          let closeTime = new Date(yearVal, monthVal - 1, dayVal, startHour, startMinute);
          closeTime.setMinutes(closeTime.getMinutes() + blockMinutes + BUFFER_MINUTES);

          setSelect('id_timeclose_day', closeTime.getDate());
          setSelect('id_timeclose_month', closeTime.getMonth() + 1);
          setSelect('id_timeclose_year', closeTime.getFullYear());
          setSelect('id_timeclose_hour', closeTime.getHours());
          setSelect('id_timeclose_minute', closeTime.getMinutes());
     }

     // --- C: TIME LIMIT (Menggunakan batas pengerjaan murni 60 menit) ---
     checkEnable('id_timelimit_enabled');
     const limitNum = document.getElementById('id_timelimit_number');
     if (limitNum) {
          limitNum.value = limitMinutes; // Diset permanen ke 60
          limitNum.dispatchEvent(new Event('input', { bubbles: true }));
          limitNum.dispatchEvent(new Event('change', { bubbles: true }));
     }
     const unitSelect = document.getElementById('id_timelimit_timeunit');
     if (unitSelect) {
          unitSelect.value = '60'; // Menit
          unitSelect.dispatchEvent(new Event('change', { bubbles: true }));
     }

     // --- D: GRADE ---
     if (sesiPts === 'remidi') {
          setSelect('id_attempts', '0'); // 0 for Unlimited (Khusus Remidi)

          const gradePassInput = document.getElementById('id_gradepass');
          if (gradePassInput) {
               gradePassInput.value = '50';
               gradePassInput.dispatchEvent(new Event('input', { bubbles: true }));
               gradePassInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
     } else {
          setSelect('id_attempts', '1'); // 1 for regular sessions
     }

     // --- E: LAYOUT - NEW PAGE ---
     setSelect('id_questionsperpage', '1');

     // --- F: REVIEW OPTIONS ---
     const reviewToUncheck = [
          'id_correctnessduring', 'id_specificfeedbackduring', 'id_generalfeedbackduring', 'id_rightanswerduring',
          'id_correctnessimmediately', 'id_specificfeedbackimmediately', 'id_generalfeedbackimmediately', 'id_rightanswerimmediately', 'id_overallfeedbackimmediately', 
          'id_correctnessopen', 'id_specificfeedbackopen', 'id_generalfeedbackopen', 'id_rightansweropen', 'id_overallfeedbackopen', 
          'id_correctnessclosed', 'id_specificfeedbackclosed', 'id_generalfeedbackclosed', 'id_rightanswerclosed', 'id_overallfeedbackclosed'
     ];

     const reviewMarks = [
          'id_maxmarksduring', 'id_marksduring',
          'id_maxmarksimmediately', 'id_marksimmediately',
          'id_maxmarksopen', 'id_marksopen',
          'id_maxmarksclosed', 'id_marksclosed'
     ];
     
     // Selalu hilangkan centang untuk opsi lain-lain
     reviewToUncheck.forEach(id => {
          const checkbox = document.getElementById(id);
          if (checkbox && checkbox.checked && !checkbox.disabled) {
               checkbox.click();
          }
     });

     if (sesiPts === 'remidi') {
          // Khusus remidi: centang nilai dan max nilai
          reviewMarks.forEach(id => {
               const checkbox = document.getElementById(id);
               if (checkbox && !checkbox.checked && !checkbox.disabled) {
                    checkbox.click();
               }
          });
     } else {
          // Sesi reguler: hilangkan centang nilai dan max nilai (seperti sebelumnya)
          reviewMarks.forEach(id => {
               const checkbox = document.getElementById(id);
               if (checkbox && checkbox.checked && !checkbox.disabled) {
                    checkbox.click();
               }
          });
     }

     // --- G: AUTO SAVE ---
     const saveButton = document.getElementById('id_submitbutton');
     if (saveButton) {
          saveButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => { saveButton.click(); }, 500);
     } else {
          alert("Waktu diisi, tapi tombol Save tidak ditemukan.");
     }
}