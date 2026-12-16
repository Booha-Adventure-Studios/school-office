/* School Office conversation.
   Each scene:
     mood:    "working" (stays at his papers), "lookup" or "nod" (glances up, then back down), "shoo" (ends the visit)
     line:    { ja, en }  what is said or described
     choices: [{ ja, en, next, leave }]  leave: true styles it as the way out
     end:     true closes the room after the line
*/

window.OFFICE_SCENES = {
  start: "arrive",

  scenes: {
    arrive: {
      mood: "working",
      line: {
        ja: "アンブローズは、書類から目を離さずにペンを走らせている。",
        en: "Ambrose keeps writing, eyes on his papers."
      },
      choices: [
        { ja: "欠席", en: "Absence", next: "absence" },
        { ja: "振替", en: "Reschedule", next: "reschedule" },
        { ja: "面談", en: "Meeting", next: "meeting" },
        { ja: "ご質問", en: "Question", next: "question" },
        { ja: "退室する", en: "Leave", next: "goodbye", leave: true }
      ]
    },

    menu: {
      mood: "working",
      line: {
        ja: "他にご用件はありますか。",
        en: "Anything else?"
      },
      choices: [
        { ja: "欠席", en: "Absence", next: "absence" },
        { ja: "振替", en: "Reschedule", next: "reschedule" },
        { ja: "面談", en: "Meeting", next: "meeting" },
        { ja: "ご質問", en: "Question", next: "question" },
        { ja: "ありがとうございました", en: "Thank you", next: "goodbye", leave: true }
      ]
    },

    absence: {
      mood: "lookup",
      line: { ja: "欠席ですね。いつのレッスンでしょう。", en: "An absence. Which lesson?" },
      choices: [
        { ja: "今日", en: "Today", next: "absenceDone" },
        { ja: "今週", en: "This week", next: "absenceDone" },
        { ja: "別の日", en: "Another day", next: "absenceDone" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    absenceDone: {
      mood: "nod",
      line: {
        ja: "承りました。どうぞお大事に。またお待ちしています。",
        en: "Noted. Take care, and we'll see you next time."
      },
      choices: [
        { ja: "他の用件", en: "Something else", next: "menu" },
        { ja: "ありがとうございました", en: "Thank you", next: "goodbye", leave: true }
      ]
    },

    reschedule: {
      mood: "lookup",
      line: { ja: "振替ですね。空いている枠をお見せします。", en: "A makeup lesson. Here are the open slots." },
      choices: [
        { ja: "準備中", en: "Coming soon", next: "menu" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    meeting: {
      mood: "lookup",
      line: { ja: "ブライアン先生との面談ですね。", en: "A meeting with Bryan." },
      choices: [
        { ja: "準備中", en: "Coming soon", next: "menu" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    question: {
      mood: "lookup",
      line: { ja: "どのようなことでしょう。", en: "What would you like to know?" },
      choices: [
        { ja: "準備中", en: "Coming soon", next: "menu" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    goodbye: {
      mood: "shoo",
      line: { ja: "はい、はい。お気をつけて。", en: "Yes, yes. Off you go." },
      end: true
    }
  }
};
