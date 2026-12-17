/* School Office conversation.
   Each scene:
     mood:    "working" (stays at his papers), "lookup" or "nod" (glances up, then back down), "shoo" (ends the visit)
     line:    { ja, en }  what Ambrose says (optional; leave out for silence)
     choices: [{ ja, en, next, leave }]  leave: true styles it as the way out
     end:     true closes the room after the line
*/

window.OFFICE_SCENES = {
  start: "arrive",

  scenes: {
    arrive: {
      mood: "working",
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

    // The absence desk. The PIN step and everything after it are built in
    // office.js from OFFICE_TEXT below, because they depend on the student.
    absence: {
      mood: "lookup",
      line: { ja: "欠席ですね。生徒さんのPINを教えてください。", en: "An absence. The student's PIN, please." },
      input: "pin"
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

/* What Ambrose says at the absence desk. {name}, {date}, {receipt} are filled in. */
window.OFFICE_TEXT = {
  pinLabel:     { ja: "PIN", en: "PIN" },
  pinNext:      { ja: "次へ", en: "Next" },
  back:         { ja: "戻る", en: "Back" },
  checking:     { ja: "少々お待ちください。", en: "One moment." },
  badPin:       { ja: "そのPINは見当たりません。もう一度どうぞ。", en: "I can't find that PIN. Once more, please." },
  slowDown:     { ja: "少し時間をおいてから、もう一度どうぞ。", en: "Please wait a little, then try again." },
  pinShared:    { ja: "このPINは確認が必要です。教室でお声がけください。", en: "This PIN needs checking. Please ask at the school." },
  noLessons:    { ja: "{name}さんのレッスンの日程が、まだ帳面にありません。教室でお声がけください。", en: "{name}'s lessons aren't in my book yet. Please ask at the school." },
  whichLesson:  { ja: "{name}さんですね。いつのレッスンでしょう。", en: "{name}. Which lesson?" },
  laterLessons: { ja: "その先のレッスンです。", en: "Later lessons." },
  today:        { ja: "今日", en: "Today" },
  more:         { ja: "もっと先", en: "Later" },
  whichReason:  { ja: "{date}ですね。理由をお選びください。", en: "{date}. And the reason?" },
  reasons: [
    { key: "sick",   ja: "体調不良",   en: "Not feeling well" },
    { key: "family", ja: "家庭の用事", en: "Family plans" },
    { key: "school", ja: "学校行事",   en: "School event" },
    { key: "other",  ja: "その他",     en: "Other" }
  ],
  writing:      { ja: "記録しています。", en: "Writing it down." },
  noted:        { ja: "承りました。受付番号は {receipt} です。", en: "Noted. Your receipt number is {receipt}." },
  alreadyNoted: { ja: "そのレッスンは、もう承っています。受付番号は {receipt} です。", en: "That lesson is already noted. Receipt {receipt}." },
  late:         { ja: "レッスン開始後のご連絡として記録しました。", en: "Noted as after the lesson started." },
  emailed:      { ja: "確認のメールをお送りしました。", en: "A confirmation email is on its way." },
  takeCare:     { ja: "どうぞお大事に。", en: "Take care." },
  dateGone:     { ja: "そのレッスンは、もう選べません。最初からどうぞ。", en: "That lesson can't be chosen now. Please start again." },
  offline:      { ja: "すみません、いま帳面が開けません。少ししてから、もう一度どうぞ。", en: "Sorry, I can't open my book right now. Please try again shortly." },
  retry:        { ja: "もう一度", en: "Try again" },
  somethingElse:{ ja: "他の用件", en: "Something else" },
  thanks:       { ja: "ありがとうございました", en: "Thank you" }
};
