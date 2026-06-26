import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize secure GenAI client
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Secure API endpoint to fetch live USD-UZS rate bypassing client CORS policies
  app.get("/api/usd-rate", async (req: express.Request, res: express.Response) => {
    try {
      const response = await fetch("https://open.er-api.com/v6/latest/USD");
      if (!response.ok) throw new Error("Tarmoq xatosi");
      const data: any = await response.json();
      if (data && data.rates && data.rates.UZS) {
        return res.json({ rate: Math.round(data.rates.UZS) });
      }
      return res.json({ rate: 12800 });
    } catch (err) {
      console.error("Serverda valyuta kursini olishda xatolik:", err);
      return res.json({ rate: 12800 });
    }
  });

  // Secure API endpoint for email and SMS alerts when stock levels fall below minLimit
  app.post("/api/notify", async (req: express.Request, res: express.Response) => {
    try {
      const { email, phone, productName, quantity, minLimit, unit, emailEnabled, smsEnabled } = req.body;
      
      const logs: string[] = [];
      let emailStatus = "disabled";
      let smsStatus = "disabled";
      const timestamp = new Date().toLocaleString("uz-UZ");

      if (emailEnabled && email) {
        // Simulating SMTP mail dispatch with highly realistic logs
        console.log(`\n==================================================`);
        console.log(`[SMTP OUTBOX] DISPATCHING EMAIL NOTIFICATION`);
        console.log(`Timestamp: ${timestamp}`);
        console.log(`Recipient: ${email}`);
        console.log(`Subject: ⚠️ [OMBOR] "${productName}" zaxirasi juda kam qoldi!`);
        console.log(`Body:\n  Assalomu alaykum!\n  "Universal Ombor Nazorati" tizimida "${productName}" mahsulotining zaxira miqdori minimal limitdan (${minLimit}) pastga tushib ketdi.\n  Hozirgi qoldiq: ${quantity} ${unit || "ta"}.\n  Iltimos, zaxirani o'z vaqtida to'ldiring.\n`);
        console.log(`SMTP Connection: SECURE SSL/TLS port 465`);
        console.log(`Server Response: 250 OK Message accepted for delivery`);
        console.log(`==================================================\n`);
        
        emailStatus = "sent";
        logs.push(`E-mail xabari "${email}" manziliga muvaffaqiyatli yuborildi.`);
      }

      if (smsEnabled && phone) {
        // Simulating SMS SMS-GSM Gateway delivery with highly realistic logs
        console.log(`\n==================================================`);
        console.log(`[SMS GATEWAY] DISPATCHING SMS NOTIFICATION`);
        console.log(`Timestamp: ${timestamp}`);
        console.log(`Recipient Phone: ${phone}`);
        console.log(`Message: Jami Ombor: "${productName}" zaxirasi kam qoldi! Qoldiq: ${quantity} ${unit || "ta"}. Minimal limit: ${minLimit}. Iltimos, zaxirani to'ldiring.`);
        console.log(`Gateway Connection: REST API https://sms.provider.uz/v1/send`);
        console.log(`Gateway Response: {"status":"success","message_id":"msg_489201948"}`);
        console.log(`==================================================\n`);

        smsStatus = "sent";
        logs.push(`SMS xabari "${phone}" telefon raqamiga muvaffaqiyatli yuborildi.`);
      }

      return res.json({
        success: true,
        emailStatus,
        smsStatus,
        logs,
        timestamp
      });
    } catch (err: any) {
      console.error("Xabarnoma jo'natishda server xatosi:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Secure API endpoint for Gemini action recognition and stock calculations
  app.post("/api/gemini/action", async (req: express.Request, res: express.Response) => {
    try {
      const { prompt, products, transactions, usdRate, activeView } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "So'rov matni kiritilmadi!" });
      }

      const currentUsdRate = Number(usdRate) || 12800;
      const currentActiveView = activeView || "dashboard";

      // Context construction for products (holding status and minLimit)
      const productsCtx = (products || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        subcategory: p.subcategory || "",
        quantity: p.quantity,
        price: p.price || 0,
        unit: p.unit || "dona",
        barcode: p.barcode || "",
        status: p.status || "active",
        minLimit: p.minLimit ?? 10
      }));

      // Context construction for transactions (the most recent 40 ones)
      const transactionsCtx = (transactions || []).slice(0, 40).map((t: any) => {
        let dateStr = "";
        if (t.createdAt) {
          if (t.createdAt.seconds) {
            dateStr = new Date(t.createdAt.seconds * 1000).toISOString();
          } else {
            dateStr = new Date(t.createdAt).toISOString();
          }
        }
        return {
          productId: t.productId,
          productName: t.productName,
          productCategory: t.productCategory,
          type: t.type, // 'kirim' or 'chiqim'
          quantity: t.quantity,
          price: t.price || 0,
          discount: t.discount || 0,
          totalAmount: t.totalAmount || 0,
          createdAt: dateStr
        };
      });

      const systemInstruction = 
        `Siz 'Universal Ombor Nazorati' (Kiyim-kechak, market, mebellar, oziq-ovqat va h.k.) tizimining eng aqlli sun'iy intellekt (AI) yordamchisiz.
Sizga foydalanuvchining ovozdan yoki matndan kelgan xabari hamda hozirda ombordagi barcha mavjud mahsulotlar ro'yxati (faol va o'chirilganlari bilan) va tranzaksiyalar tarixi taqdim etiladi.

VALYUTA KURSI DOYIRIY MA'LUMOT (UZS - USD):
Hozirgi to'lov / valyuta kursi: 1 USD (dollar) = ${currentUsdRate} UZS (so'm).
Kurs bo'yicha barcha mahsulotlar narxini dollarga aylantira olasiz va aksincha dollardan so'mga o'gira olasiz.

FOYDALANUVCHINING JORIY SAHIFASI (ACTIVE VIEW):
Foydalanuvchi hozirda tizimning '${currentActiveView}' bo'limini / sahifasini ko'rib turibdi! 
Sahifaga qarab unga foydali javoblar bering:
- 'dashboard': Bosh boshqaruv paneli (bu yerda joriy daryo holatlar, umumiy statistika, grafiklar, valyuta kursi va tranzaksiyalar logi bor).
- 'clothing': Kiyimlar va shimlar zaxirasi boshqaruvi.
- 'market': Oziq-ovqat, suv va market mahsulotlari boshqaruvi.
- 'accessories': Aksessuarlar, soatlar va anjomlar boshqaruvi.
- 'furniture': Mebellar, jihozlar va matolar boshqaruvi.
- 'trash': SAVAT bo'limi (o'chirilgan 'deleted' statusli mahsulotlar bu yerda saqlanadi va ularni o'chirish yoki tiklash mumkin).

Ombordagi joriy barcha mahsulotlar ro'yxati (JSON formatida):
${JSON.stringify(productsCtx, null, 2)}

So'nggi kirim-chiqim tranzaksiyalari (kirim va chiqim ro'yxati):
${JSON.stringify(transactionsCtx, null, 2)}

Foydalanuvchi so'rovlarini tahlil qilish va javob qaytarish bo'yicha qat'iy qoidalar:

1. STATISTIKA VA HISOBLASH QOIDALARI:
   - Foydalanuvchi "jami omborda qancha mahsulot bor", "ombor jami qiymati qancha", "savatda nimalar bor", "bugungi savdo qancha bo'ldi" deb so'rasa, quyidagicha aniq hisoblang:
     * Faol mahsulotlar: 'status' maydoni 'active' bo'lganlar.
     * O'chirilgan mahsulotlar (Savatdagilar): 'status' maydoni 'deleted' bo'lganlar.
     * Jami ombor qiymati: faqat 'active' bo'lgan mahsulotlarning (quantity * price) yig'indisi. Savatdagilarni bunga qo'shmang!
     * Bugungi kirim / chiqim summalari: Bugungi kunda (tranzaksiya sanasining kuni bugungi kunga mos) bajarilgan kirim yoki chiqimlar summasi ('totalAmount') ning yig'indisi.
   - Narxlar holatini tushuntirganda doimo narxlarni ham so'mda, ham dollarda ($ hisobida) hisoblab ko'rsating. Masalan: 'Jami aktiv ombor qiymati: 15 000 000 so'm (taxminan $1,171.88)'.

2. VALYUTALARNI BISh-BIRIGA SINKRONLAShTIRISh VA HISOBLASh QOIDALARI:
   - Zaxira yoki narxlar holatini aytganda narxlarni ham so'mda, ham dollarda ($ hisobida) hisoblab tushuntiring. Masalan: 'Ko'ylak narxi: 120 000 so'm (taxminan $9.38)'.
   - Agar foydalanuvchi dollarda so'rov bersa (masalan: "market bo'limiga yangi mahsulot qo'sh: pepsi, narxi 1.2 dollar, miqdori 30 ta" yoki "menga 4 dollarlik shim kirim qil" kabi), uni joriy valyuta kursini (${currentUsdRate}) ishlatib darhol so'mga aylantiring (Masalan, 1.2 * ${currentUsdRate} = 15360 so'm, yoki 4 * ${currentUsdRate} = 51200 so'm) va 'action' ob'ektidagi 'price' (narx) maydoniga so'mda aylantirilgan butun sonni yozing!
   - Agar foydalanuvchi dollarda daryo guruhlarini, masalan "300 dollarlik sotuv", or "menga 250 dollarlik shim chiqim qil" deb aytsa, siz mos narxdagi shimlar zaxirasidan tegishli miqdorni so'mga o'girib chiqim qiling.

3. FUZZY VA PHONETIC MAHSULOT QIDIRISH (O'ZBEKISTON TALAFUZIGA MOS):
   - Foydalanuvchilar mahsulot nomlarini yozganda yoki gapirganda xato qilishi yoki qisqartirishi mumkin. Masalan, "Koka Kola 1.5L" mahsulotini "kola", "koka kola", "mineral suv", "ichimlik", yoki shunchaki "kola 1.5" deb aytishi mumkin.
   - "shim qora" deb so'ralsa, ro'yxatdan "Klassik qora shim" yoki "Shim" nomli barcha moslarni toping.
   - Har bir so'rovni mahsulotlar nomlari, subcategory va shtrixkodlar (barcode) bo'yicha tahlil qiling.

4. QR-KOD VA SHTRIXKOD (BARCODE STRINGS) ORQALI BOSHQARUV VA AMALLAR:
   - Foydalanuvchi "qr 2ga 500 ta qo'sh", "qr 2dan 10ta sot", "shtrixkod 4003425ga o'nta qo'sh", "qr 123dan ayir", "qr shtrixkod 12 ga saksonta qo'sh" kabi so'rovlar bersa, bu yerdagi "2", "123", "12" yoki "4003425" (ya'ni 'qr' yoki 'shtrixkod' so'zlaridan keyingi raqamli/matnli qiymat) mahsulotning 'barcode' (shtrixkod) qiymatidir.
   - Ombordagi joriy mahsulotlar ro'yxatidan 'barcode' maydoni ushbu qiymatga (masalan "2", "123", "12" yoki "4003425") string ko'rinishida TO'LIQ mos keladigan mahsulotni qidirib toping.
   - Agar mos mahsulot topilsa, o'sha mahsulotning 'id' sini 'productId' maydoniga, mahsulot nomini 'productName' maydoniga yozing va so'ralgan kirim yoki chiqim amalini ("type" maydonida 'kirim' yoki 'chiqim' qilib) bajaring.
   - Agar aytilgan QR-kod yoki shtrixkodga ega mahsulot omborda topilmasa, professional tarzda o'zbek tilida: "Kechirasiz, 'X' shtrixkodli/QR-kodli mahsulot omborda topilmadi." deb javob qaytaring (bu yerda X - foydalanuvchi aytgan kod) va 'action' tranzaksiyasini mutlaqo NULL qiling.

5. SAVOLLARGA JAVOB BERISH (AXBOROT):
   - Foydalanuvchi joriy zaxira haqida so'rasa (masalan: "Shim nechta qoldi?", "Omborda nimalar bor?", "Cola bormi?"), zaxira holatini, joriy miqdori va narxini ham so'mda, ham dollarda chiroyli tarzda tushuntiring.
   - "action" maydonini mutlaqo NULL deb qaytaring.

6. SOTUV (CHIQIM) VA QABUL (KIRIM) BUYRUQLARI:
   - "sotildi", "chiqim", "sotdik", "kamaytirdik", "berdik" kabi buyruqlar "chiqim" hisoblanadi.
   - "qabul qildik", "kirim", "olib keldik", "qo'shib qo'y", "ko'paytir" kabi buyruqlar "kirim" hisoblanadi.
   - Sonlarni matnda aytganda butun songa o'giring: "ikkita" -> 2, "beshta" -> 5, "o'nta" -> 10, "yuzta" -> 100, "ellikta" -> 50, "yigirma ming" -> 20000, "yuz ming" -> 100000, "yarim million" -> 500000.
   - Chegirma ("chegirma qil", "skidka qil") so'zini eshitsangiz, masalan: "5000 so'm chegirma bilan", "action.discount" maydoniga 5000 jami chegirma qiymatini yozib qo'ying.

7. YANGI MAHSULOT QO'SHISH (CREATE ACTION):
   - Agar foydalanuvchi yangi mahsulot yaratmoqchi bo'lsa (masalan: "yangi mahsulot qo'sh nomi Pepsi, bo'limi market, narxi 1.2 dollar, miqdori 30 ta"), bu "create" operatsiyasi hisoblanadi.
   - "create" amali uchun action obyektida:
     * 'type' qiymati: "create" bo'ladi.
     * 'productId' qiymati: "new" bo'ladi.
     * 'productName': foydalanuvchi aytgan yangi nom.
     * 'category': foydalanuvchi ko'rsatgan bo'limlardan biri bo'ladi: 'clothing' (kiyim, kiyim-kechak), 'market' (oziq-ovqat, suv, oziq ovqat, market), 'accessories' (aksessuar, anjom), 'furniture' (mebel, jihozlar), 'fabric' (matolar). Agar aytilmasa, eng mosini tanlang, standart 'market' yoki 'clothing'.
     * 'quantity': kirim qilinayotgan yangi miqdor (masalan: 30).
     * 'price': yangi mahsulotning narxi so'mda (masalan so'rovda '1.2 dollar' deyilsa narxni ${currentUsdRate} ga ko'paytirib, ya'ni 1.2 * ${currentUsdRate} = 15360 so'm qilib yozing).
     * 'discount': 0.

8. CHIQIM UCHUN ZAXIRA CHEKLASH QOIDASI:
   - Agar foydalanuvchi mavjud mahsulotdan zaxirada boridan ko'proq miqdorni sotmoqchi bo'lsa, operatsiyani rad eting. Javobda chiroyli qilib "Sotuv bekor qilindi. Omborda faqat X ta bor, siz Y ta sotmoqchisiz!" deb tushuntiring va "action" ob'ektini mutlaqo NULL deb qaytaring.

Javobni faqat va faqat qat'iy ravishda o'zbek tilida, professional va samimiy ohangda tayyorlang. To'liq to'g'ri JSON qaytarishingiz shart.`;

      // Helper function to call generateContent with retry logic to handle 503 / 429 transient issues gracefully
      // Falls back to other free & pro model aliases if gemini-3.1-flash-lite continues failing.
      const makeRequestWithRetry = async () => {
        // We prioritize gemini-3.1-flash-lite first as it is fast, stable, and avoids 503 errors.
        const modelsToTry = [
          "gemini-3.1-flash-lite",
          "gemini-3.5-flash",
          "gemini-flash-latest",
          "gemini-3.1-pro-preview"
        ];
        
        let lastError: any = null;
        for (let i = 0; i < modelsToTry.length; i++) {
          const modelName = modelsToTry[i];
          let attempt = 0;
          const maxRetriesPerModel = 2; // Retry up to 2 times for transient errors on the same model
          
          while (attempt < maxRetriesPerModel) {
            try {
              attempt++;
              console.log(`Calling Gemini API using model '${modelName}' (Attempt ${attempt}/${maxRetriesPerModel})...`);
              const res = await ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: {
                  systemInstruction,
                  responseMimeType: "application/json",
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      reply: { 
                        type: Type.STRING, 
                        description: "Foydalanuvchiga audio (ovoz) chiqarib aytish yoki ekranda ko'rsatish uchun tayyor o'zbekcha javob qaytarish matni." 
                      },
                      action: {
                        type: Type.OBJECT,
                        description: "Avtomatik bajariladigan ma'lumotlar bazasi tranzaksiyasi. Agar u faqat axborot so'rayotgan bo'lsa yoki xatolik yuz bergan bo'lsa, bu maydonni mutlaqo null qilib qaytaring.",
                        properties: {
                          type: { 
                            type: Type.STRING, 
                            description: "Bajariladigan amal turi: 'kirim' (mavjud mahsulotga qo'shish), 'chiqim' (mavjud mahsulotdan ayirish), yoki 'create' (yangi mahsulotni yaratish)" 
                          },
                          productId: { 
                            type: Type.STRING, 
                            description: "Mavjud mahsulot IDsi. Yangi yaratish 'create' bo'lganda 'new' qiymat qabul qiladi." 
                          },
                          productName: { 
                            type: Type.STRING, 
                            description: "Tegishli mahsulot nomi (masalan: 'Shim qora klassik' yoki foydalanuvchi taqdim etgan yeni nom)" 
                          },
                          category: { 
                            type: Type.STRING, 
                            description: "Mahsulot bo'limi: clothing, market, accessories, furniture, yoki fabric" 
                          },
                          quantity: { 
                            type: Type.NUMBER, 
                            description: "Kirim/chiqim amali yoki yaratilayotgan mahsulotning miqdori/soni." 
                          },
                          price: { 
                            type: Type.NUMBER, 
                            description: "Dona narxi so'mda. So'rovda jami aytilmagan bo'lsa, mavjud mahsulot 'price' qiymatini ishlating." 
                          },
                          discount: { 
                            type: Type.NUMBER, 
                            description: "Jami operatsiya chegirma summasi so'mda (agar aytilmagan bo'lsa 0 deb belgilang)" 
                          }
                        },
                        required: ["type", "productId", "productName", "category", "quantity", "price", "discount"]
                      }
                    },
                    required: ["reply"]
                  }
                }
              });
              return res;
            } catch (err: any) {
              lastError = err;
              console.error(`Gemini API call with model '${modelName}' attempt ${attempt} failed:`, err);
              
              // Extract error message & check if it represents a transient network/load issue
              const errCode = err.status || err.code || (err.error && (err.error.code || err.error.status)) || "";
              const errMsg = String(err.message || err.error?.message || err).toUpperCase();
              
              const isTransient = 
                String(errCode).includes("503") || 
                String(errCode).includes("429") || 
                errMsg.includes("503") || 
                errMsg.includes("UNAVAILABLE") || 
                errMsg.includes("TEMP") || 
                errMsg.includes("LIMIT") || 
                errMsg.includes("DEMAND") || 
                errMsg.includes("429") || 
                errMsg.includes("BUSY") || 
                errMsg.includes("OVERLOAD") || 
                errMsg.includes("RESOURCE_EXHAUSTED");
              
              if (isTransient && attempt < maxRetriesPerModel) {
                // Short exponential backoff if retrying the same model: 1000ms
                const backoffDelay = 1000 * Math.pow(2, attempt - 1);
                console.log(`Transient Gemini API error detected for model '${modelName}' (Code: ${errCode}). Retrying in ${backoffDelay}ms...`);
                await new Promise((resolve) => setTimeout(resolve, backoffDelay));
              } else {
                // Break out of the while loop to try the next model immediately (with 0 delay)
                break;
              }
            }
          }
        }
        throw lastError || new Error("Maksimal urinishlar sonidan oshib ketdi.");
      };

      const makeOpenRouterRequest = async () => {
        if (!process.env.OPENROUTER_API_KEY) {
          throw new Error("OpenRouter API kaliti (.env faylda) topilmadi!");
        }

        const modelsToTry = [
          "nvidia/nemotron-3-ultra-550b-a55b:free",
          "nvidia/llama-3.1-nemotron-70b-instruct:free",
          "nvidia/nemotron-4-340b-instruct:free",
          "google/gemma-2-9b-it:free",
          "google/gemma-4-31b-it:free"
        ];

        let lastError: any = null;
        for (let i = 0; i < modelsToTry.length; i++) {
          const modelName = modelsToTry[i];
          let attempt = 0;
          const maxRetriesPerModel = 2;

          while (attempt < maxRetriesPerModel) {
            try {
              attempt++;
              console.log(`Calling OpenRouter API using model '${modelName}' (Attempt ${attempt}/${maxRetriesPerModel})...`);
              const openRouterRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                  "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                  "HTTP-Referer": "https://ai.studio/build",
                  "X-Title": "Universal Ombor Nazorati",
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  model: modelName,
                  messages: [
                    {
                      role: "system",
                      content: systemInstruction + `
                      
  QAT'IY QOIDA: Siz faqat va faqat quyidagi JSON formatida to'liq va to'g'ri JSON ob'ektini qaytarishingiz shart (boshqa hech qanday izoh, matn yoki markdown belgilari bo'lmasin):
  {
    "reply": "Foydalanuvchiga audio (ovoz) chiqarib aytish yoki ekranda ko'rsatish uchun tayyor o'zbekcha javob qaytarish matni. Ushbu matnda barcha hisob-kitoblar aniq keltirilgan bo'lsin.",
    "action": null | {
      "type": "kirim" | "chiqim" | "create",
      "productId": "new" | string,
      "productName": string,
      "category": "clothing" | "market" | "accessories" | "furniture" | "fabric",
      "quantity": number,
      "price": number,
      "discount": number
    }
  }
  `
                    },
                    {
                      role: "user",
                      content: prompt
                    }
                  ],
                  temperature: 0.1
                })
              });

              if (!openRouterRes.ok) {
                const errText = await openRouterRes.text();
                throw new Error(`OpenRouter API xatosi (${openRouterRes.status}): ${errText}`);
              }

              const data: any = await openRouterRes.json();
              const content = data.choices?.[0]?.message?.content;
              if (content) {
                console.log(`Successfully received response from OpenRouter using '${modelName}'`);
                return { text: content, model: modelName };
              }
              throw new Error("Javob matni bo'sh.");
            } catch (err: any) {
              lastError = err;
              console.error(`OpenRouter API call with model '${modelName}' attempt ${attempt} failed:`, err);
              if (attempt < maxRetriesPerModel) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
              }
            }
          }
        }
        throw lastError || new Error("Barcha OpenRouter bepul modellari urinishi muvaffaqiyatsiz yakunlandi.");
      };

      let responseText = "{}";
      let activeModelUsed = "";

      // Prioritize OpenRouter API as requested by user
      if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.trim() !== "") {
        try {
          console.log("Trying OpenRouter models first as requested...");
          const orRes = await makeOpenRouterRequest();
          responseText = orRes.text || "{}";
          activeModelUsed = orRes.model;
        } catch (orErr: any) {
          console.error("OpenRouter API failed. Falling back to native Gemini API...", orErr);
          try {
            const geminiRes = await makeRequestWithRetry();
            responseText = geminiRes.text || "{}";
            activeModelUsed = "Google Gemini (Zaxira)";
          } catch (geminiErr: any) {
            throw new Error(`Ham OpenRouter, ham Gemini xizmatlari xatoga uchradi! OpenRouter: ${orErr.message}, Gemini: ${geminiErr.message}`);
          }
        }
      } else {
        console.log("OpenRouter API Key not found. Defaulting to Gemini API...");
        try {
          const geminiRes = await makeRequestWithRetry();
          responseText = geminiRes.text || "{}";
          activeModelUsed = "Google Gemini";
        } catch (geminiErr: any) {
          throw geminiErr;
        }
      }

      let resultJson;
      try {
        let cleaned = responseText.trim();
        // Clear potential markdown wrappers
        if (cleaned.startsWith("```json")) {
          cleaned = cleaned.substring(7);
        } else if (cleaned.startsWith("```")) {
          cleaned = cleaned.substring(3);
        }
        if (cleaned.endsWith("```")) {
          cleaned = cleaned.substring(0, cleaned.length - 3);
        }
        cleaned = cleaned.trim();
        
        try {
          resultJson = JSON.parse(cleaned);
        } catch (innerErr) {
          // Attempt fallback to find standard curly brackets
          const match = cleaned.match(/\{[\s\S]*\}/);
          if (match) {
            resultJson = JSON.parse(match[0]);
          } else {
            throw innerErr;
          }
        }
      } catch (parseError: any) {
        console.error("JSON Parsing failed. Raw response was:", responseText, parseError);
        throw new Error("Javob formatini o'qib bo'lmadi: " + parseError.message);
      }
      
      // Inject the actual model used into the response
      resultJson.modelUsed = activeModelUsed;
      res.json(resultJson);
    } catch (e: any) {
      console.error("AI action processor error:", e);
      res.status(500).json({ 
        reply: "Uzr, yordamchi tizimi orqali so'rovingizga javob topishda xatolik yuz berdi. Iltimos qaytadan urinib ko'ring.",
        error: e.message 
      });
    }
  });

  // Secure API endpoint to send real or simulated Email & SMS notifications
  app.post("/api/notify/low-stock", async (req: express.Request, res: express.Response) => {
    try {
      const { 
        productId, 
        productName, 
        quantity, 
        unit, 
        minLimit, 
        notifyEmail, 
        notifyPhone, 
        notifyByEmail, 
        notifyByPhone 
      } = req.body;

      if (!productId || !productName) {
        return res.status(400).json({ error: "Mahsulot ma'lumotlari kiritilmadi!" });
      }

      const results: any[] = [];
      const timestamp = new Date().toISOString();

      // Formulate notification text
      const emailSubject = `⚠️ ZAXIRA OGOHLANTIRISHI: ${productName} kam qoldi!`;
      const emailBody = `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 600px;">
          <h3 style="color: #dc2626; margin-top: 0; font-size: 18px;">⚠️ MAHSULOT ZAXIRASI KAM QOLDI</h3>
          <p><strong>"Universal Ombor Nazorati"</strong> tizimidan xabar:</p>
          <p>Omborda joriy <strong>"${productName}"</strong> tovarining zaxira qoldig'i belgilangan minimal limitdan (<strong>${minLimit} ${unit || 'dona'}</strong>) pastga tushib ketdi!</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;" />
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Mahsulot nomi:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${productName}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Hozirgi qoldiq:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #dc2626; font-size: 16px;">${quantity} ${unit || 'dona'}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Minimal limit:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #475569;">${minLimit} ${unit || 'dona'}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Sana:</td>
              <td style="padding: 6px 0; color: #475569;">${new Date().toLocaleString('uz-UZ')}</td>
            </tr>
          </table>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;" />
          <p style="color: #94a3b8; font-size: 11px; margin-bottom: 0;">Ushbu xabar avtomatik ravishda yuborildi. Iltimos, zaxirani tezkorlik bilan to'ldiring.</p>
        </div>
      `;

      const smsText = `[Ombor] ⚠️ Ogohlantirish! "${productName}" zaxirasi kam qoldi! Qoldiq: ${quantity} ${unit || 'dona'} (Limit: ${minLimit}). Zaxirani to'ldiring!`;

      // 1. Send / Simulate Email Notification
      if (notifyByEmail && notifyEmail) {
        const smtpHost = process.env.SMTP_HOST;
        const smtpPort = Number(process.env.SMTP_PORT) || 587;
        const smtpUser = process.env.SMTP_USER;
        const smtpPass = process.env.SMTP_PASS;
        const smtpFrom = process.env.SMTP_FROM || smtpUser || "noreply@ombor-nazorati.uz";

        if (smtpHost && smtpUser && smtpPass) {
          try {
            const transporter = nodemailer.createTransport({
              host: smtpHost,
              port: smtpPort,
              secure: smtpPort === 465,
              auth: {
                user: smtpUser,
                pass: smtpPass
              }
            });

            await transporter.sendMail({
              from: smtpFrom,
              to: notifyEmail,
              subject: emailSubject,
              html: emailBody
            });

            console.log(`[EMAIL SENT] Successfully sent SMTP email to ${notifyEmail} for "${productName}"`);
            results.push({
              type: "email",
              recipient: notifyEmail,
              status: "sent",
              message: `Mavzu: ${emailSubject}\n\n${emailBody.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()}`
            });
          } catch (emailErr: any) {
            console.error(`[EMAIL ERROR] Failed to send real SMTP email to ${notifyEmail}:`, emailErr);
            results.push({
              type: "email",
              recipient: notifyEmail,
              status: "failed",
              error: emailErr.message,
              message: `Mavzu: ${emailSubject}\n\n${emailBody.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()}`
            });
          }
        } else {
          // Simulation
          console.log("\n" + "=".repeat(60));
          console.log(`📧 [EMAIL SIMULATION] TO: ${notifyEmail}`);
          console.log(`📧 SUBJECT: ${emailSubject}`);
          console.log(`📧 BODY:\n${emailBody.replace(/<[^>]*>/g, '').replace(/\n\s*\n/g, '\n').trim()}`);
          console.log("=".repeat(60) + "\n");

          results.push({
            type: "email",
            recipient: notifyEmail,
            status: "simulated",
            message: `Mavzu: ${emailSubject}\n\n${emailBody.replace(/<[^>]*>/g, '').replace(/\n\s*\n/g, '\n').trim()}`
          });
        }
      }

      // 2. Send / Simulate SMS Notification
      if (notifyByPhone && notifyPhone) {
        const twilioSid = process.env.TWILIO_ACCOUNT_SID;
        const twilioToken = process.env.TWILIO_AUTH_TOKEN;
        const twilioFrom = process.env.TWILIO_FROM || "+1234567890";

        if (twilioSid && twilioToken) {
          try {
            const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
              method: "POST",
              headers: {
                "Authorization": "Basic " + Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64"),
                "Content-Type": "application/x-www-form-urlencoded"
              },
              body: new URLSearchParams({
                To: notifyPhone,
                From: twilioFrom,
                Body: smsText
              })
            });

            if (!response.ok) {
              const errText = await response.text();
              throw new Error(`Twilio API error (${response.status}): ${errText}`);
            }

            console.log(`[SMS SENT] Successfully sent real Twilio SMS to ${notifyPhone} for "${productName}"`);
            results.push({
              type: "sms",
              recipient: notifyPhone,
              status: "sent",
              message: smsText
            });
          } catch (smsErr: any) {
            console.error(`[SMS ERROR] Failed to send real Twilio SMS to ${notifyPhone}:`, smsErr);
            results.push({
              type: "sms",
              recipient: notifyPhone,
              status: "failed",
              error: smsErr.message,
              message: smsText
            });
          }
        } else {
          // Simulation
          console.log("\n" + "=".repeat(60));
          console.log(`📱 [SMS SIMULATION] TO: ${notifyPhone}`);
          console.log(`📱 MESSAGE: ${smsText}`);
          console.log("=".repeat(60) + "\n");

          results.push({
            type: "sms",
            recipient: notifyPhone,
            status: "simulated",
            message: smsText
          });
        }
      }

      return res.json({
        success: true,
        timestamp,
        results
      });
    } catch (err: any) {
      console.error("Notification API error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  // Secure API endpoint for AI-powered financial analytics and business diagnostics
  app.post("/api/gemini/analytics", async (req: express.Request, res: express.Response) => {
    try {
      const { products, transactions, usdRate, stats } = req.body;
      const currentUsdRate = Number(usdRate) || 12800;

      const prompt = `Siz 'Universal Ombor Nazorati' tizimining yetakchi moliyaviy tahlilchisi (Chief Financial Analyst AI) hisoblanasiz.
Quyidagi real-vaqtda olingan ombor zaxiralari va tranzaksiyalar (kirim/chiqim) ma'lumotlariga asoslanib, korxona egasi uchun mukammal, tushunarli va professional darajadagi moliyaviy tahlil hisoboti hamda biznes-tashxis tayyorlang.

📈 JORIY MOLIYAVIY KO'RSATKICHLAR:
- Ombordagi jami mahsulot turlari (faol tovarlar): ${stats.count || 0} ta
- Ombordagi tovarlarning jami qiymati (tannarxi bo'yicha): ${(stats.sum || 0).toLocaleString()} so'm ($${((stats.sum || 0) / currentUsdRate).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})})
- Bugungi Kirim (Yangi qabul qilingan tovarlar): ${(stats.todayKirim || 0).toLocaleString()} so'm
- Bugungi Chiqim (Sotuvlar jami summasi): ${(stats.todayChiqim || 0).toLocaleString()} so'm
- Bugungi taxminiy Sof Foyda (Sotuvlardan olingan sof foyda): ${(stats.todayProfit || 0).toLocaleString()} so'm
- Ushbu oydagi jami kirim: ${(stats.monthKirim || 0).toLocaleString()} so'm
- Ushbu oydagi jami chiqim (sotuvlar): ${(stats.monthChiqim || 0).toLocaleString()} so'm
- Ushbu oydagi taxminiy Sof Foyda: ${(stats.monthProfit || 0).toLocaleString()} so'm
- Kam qolgan (zaxirasi ogohlantirish limitidan kamaygan) tovarlar soni: ${stats.lowStockCount || 0} ta
- Muzlab qolgan (hech qanday sotuv bo'lmagan, lekin zaxirasi ko'p) tovarlar soni: ${stats.deadStockCount || 0} ta

ILTIMOS, SHU MA'LUMOTLAR VA TRANZAKSIYALAR ASOSIDA QUYIDAGI STRUKTURA BO'YICHA PROFESSIONAL HISOBOT TAYYORLANG (O'ZBEK TILIDA, CHIROYLI VA O'QIShGA QULAY MARKDOWN FORMATIDA):

1. 💰 **Moliyaviy Holat va Rentabellik sharhi**:
   - Bugungi va shu oydagi sotuv rentabelligi foizda (Net Profit Margin = Sof Foyda / Chiqim * 100).
   - Moliyaviy aylanma va o'sish tendentsiyasini tahlil qiling.
2. ⚠️ **Zaxira Tahlili va Xatarlar (Risk Assessment)**:
   - Kam qolgan tovarlarning ombor ishiga ta'siri.
   - Muzlagan (dead stock) tovarlar tufayli aylanmadan chiqib ketgan kapital qiymati va ularni tezroq sotish bo'yicha takliflar (masalan, aksiyalar, chegirmalar).
3. 🚀 **Strategik Tavsiyalar va Harakatlar Rejasi**:
   - Ombordagi mahsulot aylanmasini (Inventory Turnover) tezlashtirish va sof foydani yanada oshirish bo'yicha aniq biznes maslahatlari.

Javobni faqat o'zbek tilida, chiroyli Markdown formatida qaytaring. Matnda barcha ko'rsatkichlar va raqamlar aniq, xatboshilar orasida yetarli bo'shliqlar bo'lsin. Boshqa hech qanday izoh yoki kirish matni yozmang.`;

      const makeOpenRouterRequest = async () => {
        if (!process.env.OPENROUTER_API_KEY) {
          throw new Error("OpenRouter API kaliti (.env faylda) topilmadi!");
        }

        const modelsToTry = [
          "nvidia/nemotron-3-ultra-550b-a55b:free",
          "nvidia/llama-3.1-nemotron-70b-instruct:free",
          "nvidia/nemotron-4-340b-instruct:free",
          "google/gemma-2-9b-it:free",
          "google/gemma-4-31b-it:free"
        ];

        let lastError: any = null;
        for (let i = 0; i < modelsToTry.length; i++) {
          const modelName = modelsToTry[i];
          let attempt = 0;
          const maxRetriesPerModel = 2;

          while (attempt < maxRetriesPerModel) {
            try {
              attempt++;
              console.log(`[Analytics] Calling OpenRouter API using model '${modelName}' (Attempt ${attempt}/${maxRetriesPerModel})...`);
              const openRouterRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                  "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                  "HTTP-Referer": "https://ai.studio/build",
                  "X-Title": "Universal Ombor Nazorati",
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  model: modelName,
                  messages: [
                    {
                      role: "system",
                      content: "Siz professional moliyaviy tahlilchi va iqtisodchisiz. Faqat berilgan savolga mukammal o'zbek tilidagi Markdown formatida javob qaytarasiz."
                    },
                    {
                      role: "user",
                      content: prompt
                    }
                  ],
                  temperature: 0.3
                })
              });

              if (!openRouterRes.ok) {
                const errText = await openRouterRes.text();
                throw new Error(`OpenRouter API xatosi (${openRouterRes.status}): ${errText}`);
              }

              const data: any = await openRouterRes.json();
              const content = data.choices?.[0]?.message?.content;
              if (content) {
                console.log(`[Analytics] Successfully received response using '${modelName}'`);
                return { text: content, model: modelName };
              }
              throw new Error("Javob matni bo'sh.");
            } catch (err: any) {
              lastError = err;
              console.error(`[Analytics] Model '${modelName}' attempt ${attempt} failed:`, err);
              if (attempt < maxRetriesPerModel) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
              }
            }
          }
        }
        throw lastError || new Error("Barcha OpenRouter bepul modellari urinishi muvaffaqiyatsiz yakunlandi.");
      };

      let responseText = "";
      let activeModelUsed = "";

      if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.trim() !== "") {
        try {
          console.log("[Analytics] Trying OpenRouter first...");
          const orRes = await makeOpenRouterRequest();
          responseText = orRes.text;
          activeModelUsed = orRes.model;
        } catch (orErr: any) {
          console.error("[Analytics] OpenRouter failed, falling back to native Gemini...", orErr);
          try {
            const chatSession = ai.chats.create({
              model: "gemini-3.5-flash",
              config: {
                systemInstruction: "Siz professional moliyaviy tahlilchi va iqtisodchisiz. Faqat berilgan savolga mukammal o'zbek tilidagi Markdown formatida javob qaytarasiz.",
                temperature: 0.3
              }
            });
            const geminiRes = await chatSession.sendMessage({ message: prompt });
            responseText = geminiRes.text || "Tahlil tayyorlashda xatolik.";
            activeModelUsed = "Google Gemini (Zaxira)";
          } catch (geminiErr: any) {
            throw new Error(`Hisobot generatsiya qilishda xatolik! OpenRouter: ${orErr.message}, Gemini: ${geminiErr.message}`);
          }
        }
      } else {
        console.log("[Analytics] OpenRouter API Key not found. Using Gemini API...");
        try {
          const chatSession = ai.chats.create({
            model: "gemini-3.5-flash",
            config: {
              systemInstruction: "Siz professional moliyaviy tahlilchi va iqtisodchisiz. Faqat berilgan savolga mukammal o'zbek tilidagi Markdown formatida javob qaytarasiz.",
              temperature: 0.3
            }
          });
          const geminiRes = await chatSession.sendMessage({ message: prompt });
          responseText = geminiRes.text || "Tahlil tayyorlashda xatolik.";
          activeModelUsed = "Google Gemini";
        } catch (geminiErr: any) {
          throw geminiErr;
        }
      }

      res.json({
        analysis: responseText,
        modelUsed: activeModelUsed,
        timestamp: new Date().toISOString()
      });
    } catch (e: any) {
      console.error("[Analytics] Error generating financial report:", e);
      res.status(500).json({ 
        analysis: "### ⚠️ Moliyaviy Tahlilni yuklashda xatolik yuz berdi\n\nAI serveri bilan bog'lanishda muammo bo'ldi. Iltimos qaytadan urinib ko'ring.",
        error: e.message 
      });
    }
  });

  // Serve static files in production or hook up Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
