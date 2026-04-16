import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding LinguaQuest database...");

  // ─── Language Set: Yoruba ─────────────────────────────────────────────────
  const yoruba = await prisma.languageSet.upsert({
    where: { code: "yo" },
    update: {},
    create: {
      code: "yo",
      name: "Yoruba",
      instructionText: `Yoruba is a tonal language spoken by over 40 million people across West Africa.

Every syllable has a tone: high (á), mid (a), or low (à). These tones are not decoration — they completely change the meaning of words:
• "ọba" means king
• "oba" means nothing meaningful
• "àgbàdo" means corn/maize

The letters ọ, ẹ, and ṣ are unique to Yoruba and have dots underneath them. They represent distinct sounds:
• ọ — like the 'o' in "more"
• ẹ — like the 'e' in "bed"
• ṣ — like the 'sh' in "she"

In LinguaQuest, you will hear short audio clips and transcribe them accurately — with all tone marks and diacritic characters. Missing a single mark changes meaning, so precision matters.`,
    },
  });

  // ─── Admin User ───────────────────────────────────────────────────────────
  await prisma.adminUser.upsert({
    where: { email: "admin@linguaquest.local" },
    update: {},
    create: {
      email: "admin@linguaquest.local",
      passwordHash: await bcrypt.hash("Admin1234!", 12),
    },
  });
  console.log("  ✓ Admin user: admin@linguaquest.local / Admin1234!");

  // ─── Access Codes ─────────────────────────────────────────────────────────
  const demoCodes = ["DEMO2024", "TESTCODE", "YORUBA01", "LANGUAGE"];
  for (const code of demoCodes) {
    await prisma.accessCode.upsert({
      where: { code },
      update: {},
      create: {
        code,
        type: "multi_use",
        maxUses: 100,
        languageSetId: yoruba.id,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      },
    });
  }
  console.log(`  ✓ Access codes: ${demoCodes.join(", ")}`);

  // ─── Easy Level Questions ─────────────────────────────────────────────────
  // NOTE: Replace fileUrl with real audio file paths under backend/uploads/audio/
  // The app will show "No audio" gracefully if files are missing.
  // Format: /uploads/audio/filename.mp3

  const easyQuestions = [
    {
      fileUrl: "/uploads/audio/easy_01.mp3",
      correct: "Ọbá wà nílé",
      distractors: ["Oba wa nile", "Ọba wa nile", "Oba wa nílé"],
      tags: ["greetings", "royalty"],
    },
    {
      fileUrl: "/uploads/audio/easy_02.mp3",
      correct: "Mo fẹ́ jẹ Iyán",
      distractors: ["Mo fe je iyan", "Mo fẹ je iyàn", "Mo fẹ́ jẹ ìyàn"],
      tags: ["food", "desires"],
    },
    {
      fileUrl: "/uploads/audio/easy_03.mp3",
      correct: "Ẹ káàárọ̀ o",
      distractors: ["E kaaro o", "Ẹ kaaro o", "E káàárọ̀ o"],
      tags: ["greetings", "morning"],
    },
    {
      fileUrl: "/uploads/audio/easy_04.mp3",
      correct: "Àgbàdo ní adùn",
      distractors: ["Agbado ní adun", "Àgbàdo ni àdùn", "Agbado ní àdùn"],
      tags: ["food", "adjectives"],
    },
    {
      fileUrl: "/uploads/audio/easy_05.mp3",
      correct: "Ọmọ náà ń sunkún",
      distractors: ["Omo naa n sunkun", "Ọmo náà ń sunkún", "Ọmọ naa n sunkun"],
      tags: ["children", "emotions"],
    },
    {
      fileUrl: "/uploads/audio/easy_06.mp3",
      correct: "Ìwé mi wà nílé",
      distractors: ["Iwe mi wa nile", "Ìwé mi wa nílé", "Iwe mi wà nile"],
      tags: ["objects", "location"],
    },
  ];

  for (const q of easyQuestions) {
    const existing = await prisma.audioItem.findFirst({
      where: { fileUrl: q.fileUrl },
    });
    if (existing) continue;

    await prisma.audioItem.create({
      data: {
        languageSetId: yoruba.id,
        level: "easy",
        fileUrl: q.fileUrl,
        tags: JSON.stringify(q.tags),
        transcript: { create: { correctTranscript: q.correct } },
        distractors: {
          create: q.distractors.map((text) => ({
            text,
            errorType: "distractor",
          })),
        },
      },
    });
  }
  console.log(`  ✓ ${easyQuestions.length} Easy questions`);

  // ─── Medium Level Questions ───────────────────────────────────────────────
  const mediumQuestions = [
    {
      fileUrl: "/uploads/audio/medium_01.mp3",
      correct: "Ọkùnrin náà ń rìn lọ síbẹ̀",
      tags: ["movement", "people"],
    },
    {
      fileUrl: "/uploads/audio/medium_02.mp3",
      correct: "Omi tútù ló dára fún ara",
      tags: ["health", "water"],
    },
    {
      fileUrl: "/uploads/audio/medium_03.mp3",
      correct: "Àwọn ọmọ ìjọba ń ṣiṣẹ́ lọnà",
      tags: ["government", "work"],
    },
    {
      fileUrl: "/uploads/audio/medium_04.mp3",
      correct: "Ijọ́ àárọ̀ ló dára jùlọ fún ẹ̀kọ́",
      tags: ["education", "time"],
    },
  ];

  for (const q of mediumQuestions) {
    const existing = await prisma.audioItem.findFirst({
      where: { fileUrl: q.fileUrl },
    });
    if (existing) continue;

    await prisma.audioItem.create({
      data: {
        languageSetId: yoruba.id,
        level: "medium",
        fileUrl: q.fileUrl,
        tags: JSON.stringify(q.tags),
        transcript: { create: { correctTranscript: q.correct } },
      },
    });
  }
  console.log(`  ✓ ${mediumQuestions.length} Medium questions`);

  // ─── Hard Level Questions ─────────────────────────────────────────────────
  const hardQuestions = [
    // Full transcription
    {
      fileUrl: "/uploads/audio/hard_01.mp3",
      subMode: "full",
      correct:
        "Àwọn ọlọ́pàá ń ṣọ àwọn ìlú ní àárọ̀ àti òru láti dáàbò bò wọn lọ́wọ́ àwọn olè",
      tags: ["government", "law", "complex"],
    },
    // Gap fill
    {
      fileUrl: "/uploads/audio/hard_02.mp3",
      subMode: "gap_fill",
      correct: "Ìwé pẹlẹbẹ ni ó wà lórí tábìlì náà",
      gapTemplate: JSON.stringify({
        template: "Ìwé [BLANK] ni ó wà lórí [BLANK] náà",
        gaps: [
          { index: 0, answer: "pẹlẹbẹ" },
          { index: 1, answer: "tábìlì" },
        ],
      }),
      tags: ["objects", "location"],
    },
    // Correction task
    {
      fileUrl: "/uploads/audio/hard_03.mp3",
      subMode: "correction",
      correct: "Ọmọ ọ̀dọ̀ náà kọ ìwé rẹ̀ pẹ̀lú ìtara",
      errorTemplate: JSON.stringify({
        template: "Omo odo naa ko iwe rẹ̀ pẹ̀lú ìtara",
        errors: [
          { start: 0, end: 3, correct: "Ọmọ" },
          { start: 4, end: 6, correct: "ọ̀dọ̀" },
          { start: 11, end: 13, correct: "kọ" },
          { start: 14, end: 17, correct: "ìwé" },
        ],
      }),
      tags: ["education", "correction"],
    },
    // Full transcription 2
    {
      fileUrl: "/uploads/audio/hard_04.mp3",
      subMode: "full",
      correct: "Ìgbàgbọ́ àti ìfẹ́ ni ó mú kí ẹbí pọ̀ mọ́ra",
      tags: ["family", "values"],
    },
  ];

  for (const q of hardQuestions) {
    const existing = await prisma.audioItem.findFirst({
      where: { fileUrl: q.fileUrl },
    });
    if (existing) continue;

    await prisma.audioItem.create({
      data: {
        languageSetId: yoruba.id,
        level: "hard",
        subMode: q.subMode,
        fileUrl: q.fileUrl,
        tags: JSON.stringify(q.tags),
        transcript: {
          create: {
            correctTranscript: q.correct,
            gapTemplate: "gapTemplate" in q ? q.gapTemplate : null,
            errorTemplate: "errorTemplate" in q ? q.errorTemplate : null,
          },
        },
      },
    });
  }
  console.log(`  ✓ ${hardQuestions.length} Hard questions`);

  console.log("\n✅ Seeding complete!");
  console.log("\n📋 Demo access codes:");
  demoCodes.forEach((c) => console.log(`   • ${c}`));
  console.log("\n🔑 Admin credentials:");
  console.log("   Email:    admin@linguaquest.local");
  console.log("   Password: Admin1234!");
  console.log(
    "\n⚠️  Add your MP3 files to backend/uploads/audio/ matching the filenames above.",
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
