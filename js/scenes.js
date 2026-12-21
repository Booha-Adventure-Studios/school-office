/* School Office conversation.
   Each scene:
     mood:    "working" (stays at his papers), "lookup" or "nod" (glances up, then back down), "shoo" (ends the visit)
     line:    { ja, en }  what Ambrose says (optional; leave out for silence)
     choices: [{ ja, en, next, leave, url }]  leave: true styles it as the way out;
              url opens that page in a new tab and keeps the choices on screen
     end:     true closes the room after the line
     desk:    "absence" | "note" | "contact" | "reschedule" | "meeting" | "ask"
              finds the student first (office.js), then runs that errand
*/

window.OFFICE_SCENES = {
  start: "arrive",

  scenes: {
    arrive: {
      mood: "working",
      choices: [
        { ja: "はじめに・ご登録", en: "Start here: register", next: "contact" },
        { ja: "欠席", en: "Absence", next: "absence" },
        { ja: "遅刻・お迎え", en: "Drop-off & pickup", next: "note" },
        { ja: "振替", en: "Reschedule", next: "reschedule" },
        { ja: "面談", en: "Meeting", next: "meeting" },
        { ja: "ご質問", en: "Question", next: "question" },
        { ja: "ホームページへ", en: "Homepage", next: "goodbye", leave: true }
      ]
    },

    menu: {
      mood: "working",
      line: {
        ja: "他にご用件はありますか。",
        en: "Anything else?"
      },
      choices: [
        { ja: "はじめに・ご登録", en: "Start here: register", next: "contact" },
        { ja: "欠席", en: "Absence", next: "absence" },
        { ja: "遅刻・お迎え", en: "Drop-off & pickup", next: "note" },
        { ja: "振替", en: "Reschedule", next: "reschedule" },
        { ja: "面談", en: "Meeting", next: "meeting" },
        { ja: "ご質問", en: "Question", next: "question" },
        { ja: "ありがとうございました", en: "Thank you", next: "goodbye", leave: true }
      ]
    },

    // The desk errands. Finding the student and everything after it are
    // built in office.js from OFFICE_TEXT below, because they depend on the student.
    absence: {
      desk: "absence",
      line: { ja: "欠席ですね。", en: "An absence." }
    },

    note: {
      desk: "note",
      line: { ja: "今日の送り迎えのことですね。", en: "About today's drop-off or pickup." }
    },

    contact: {
      desk: "contact",
      line: { ja: "ご連絡先の登録ですね。", en: "Your contact details." }
    },

    reschedule: {
      mood: "lookup",
      line: {
        ja: "振替ですね。通常のクラスと同じ時間帯でしたら、たいてい大丈夫です。平日の生徒さんは土曜の午前に、土曜の生徒さんは平日に振替ができます。",
        en: "A makeup lesson. The same time as the usual class is generally fine. Weekday students can make up on Saturday morning, and Saturday students on a weekday."
      },
      choices: [
        { ja: "次へ", en: "Next", next: "rescheduleMore" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    rescheduleMore: {
      mood: "working",
      line: {
        ja: "プライベートレッスンは振替が難しく、英語塾とお試し期間（最初の8回）は振替がありません。月曜・金曜と第5週はお休みです。ブライアン先生が調整しますので、少しお時間をください。",
        en: "Private lessons are hard to make up, and there are no makeups for Juku or the trial period (first 8 lessons). The school is closed on Mondays, Fridays and the 5th week. Bryan will arrange it, so please allow a little time."
      },
      choices: [
        { ja: "振替を申し込む", en: "Request a makeup", next: "rescheduleDesk" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    rescheduleDesk: {
      desk: "reschedule",
      line: { ja: "かしこまりました。", en: "Certainly." }
    },

    meeting: {
      mood: "lookup",
      line: {
        ja: "ブライアン先生との面談ですね。土曜の午後と、日曜の午前・午後に、30分ずつお取りできます。ご希望の時間をうかがって、先生から確定のご連絡をします。",
        en: "A meeting with Bryan. There are 30-minute times on Saturday afternoons and Sunday mornings and afternoons. Tell me the time you'd like, and Bryan will confirm it."
      },
      choices: [
        { ja: "日時を選ぶ", en: "Choose a time", next: "meetingDesk" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    meetingDesk: {
      desk: "meeting",
      line: { ja: "かしこまりました。", en: "Certainly." }
    },

    question: {
      mood: "lookup",
      line: { ja: "どのようなことでしょう。", en: "What would you like to know?" },
      choices: [
        { ja: "お休みの日", en: "Holidays", next: "qHolidays" },
        { ja: "宿題", en: "Homework", next: "qHomework" },
        { ja: "持ち物", en: "What to bring", next: "qBring" },
        { ja: "PINのこと", en: "PIN help", next: "qPin" },
        { ja: "アプリの準備", en: "App setup", next: "qApp" },
        { ja: "先生に伝える", en: "Ask Bryan", next: "qAsk" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    // Answers from Booha World (how-to.html and school.html), 2026-12-19.
    qHolidays: {
      mood: "nod",
      line: {
        ja: "レッスンは火・水・木と土曜日で、月4回です。月曜と金曜はお休みで、第5週もレッスンはありません。そのほかのお休みは、ホームページをご覧ください。",
        en: "Lessons are on Tuesday, Wednesday, Thursday and Saturday, four a month. Mondays and Fridays are closed, and there are no lessons in the 5th week. For other closures, please check the homepage."
      },
      choices: [
        { ja: "ホームページを見る", en: "Open the homepage", url: "https://www.bryanharper.tokyo/" },
        { ja: "他の質問", en: "Another question", next: "question" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    qHomework: {
      mood: "nod",
      line: {
        ja: "宿題は、最低でも今週の単語15個です。かわりに、Reading Comprehensionの本（任意）でもかまいません。英語塾クラスはノートの宿題はなく、Booha Adventureで復習してきてください。",
        en: "Homework is at least this week's 15 words, or the optional Reading Comprehension book instead. Juku Class has no notebook homework; just review the week in Booha Adventure."
      },
      choices: [
        { ja: "他の質問", en: "Another question", next: "question" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    qBring: {
      mood: "nod",
      line: {
        ja: "毎回、スマホかタブレットと、英語ノート（4線ノート）をお持ちください。英語塾クラスはイヤホンもどうぞ。",
        en: "Bring a phone or tablet and a 4-line English notebook every week. Juku students, bring earbuds too."
      },
      choices: [
        { ja: "他の質問", en: "Another question", next: "question" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    qPin: {
      mood: "nod",
      line: {
        ja: "PINは生徒1人に1つで、どの端末でも使えます。ログインできるのは同時に1台だけです。PINは他の人に教えないでください。",
        en: "Each student has one PIN for any device, signed in on one device at a time. Keep it private."
      },
      choices: [
        { ja: "くわしい説明", en: "Full guide", url: "https://booha-adventure-studios.github.io/booha-world/how-to.html" },
        { ja: "他の質問", en: "Another question", next: "question" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    qApp: {
      mood: "nod",
      line: {
        ja: "Booha Adventureはブラウザから追加するアプリです。iPadやiPhoneはSafariの共有ボタンから「ホーム画面に追加」、AndroidはChromeの「インストール」。名前とPINでログインします。",
        en: "Booha Adventure is added from the browser. On iPad or iPhone, Safari's Share button, then Add to Home Screen; on Android, Install in Chrome. Then sign in with name and PIN."
      },
      choices: [
        { ja: "くわしい説明", en: "Full guide", url: "https://booha-adventure-studios.github.io/booha-world/how-to.html" },
        { ja: "Booha Adventureを開く", en: "Open Booha Adventure", url: "https://www.bryanharper.tokyo/enter-booha" },
        { ja: "他の質問", en: "Another question", next: "question" },
        { ja: "戻る", en: "Back", next: "menu", leave: true }
      ]
    },

    // Anything else, including leaving the school or a complaint: a private note to Bryan.
    qAsk: {
      desk: "ask",
      line: { ja: "ブライアン先生にお伝えすることですね。", en: "Something for Bryan." }
    },

    goodbye: {
      mood: "shoo",
      line: { ja: "はい、はい。お気をつけて。", en: "Yes, yes. Off you go." },
      end: true
    }
  }
};

/* What Ambrose says at the desk. {name}, {date}, {receipt}, {email}, {names} are filled in. */
window.OFFICE_TEXT = {
  // Finding the student
  askPin:       { ja: "生徒さんのPINを教えてください。", en: "The student's PIN, please." },
  whoFor:       { ja: "どなたのご用件でしょう。", en: "Who is it for?" },
  studentName:  { ja: "{name}さん", en: "{name}" },
  someoneElse:  { ja: "別の生徒さん", en: "Someone else" },
  forgetPins:   { ja: "PINを消す", en: "Forget PINs here" },
  pinsForgotten:{ ja: "この端末に覚えていたPINを消しました。", en: "I've forgotten the PINs on this device." },
  pinChanged:   { ja: "PINが変わったようです。新しいPINを教えてください。", en: "That PIN seems to have changed. The new one, please." },

  // Contact email
  registerFirst:{ ja: "{name}さんですね。ご連絡先のメールアドレスが、まだ帳面にありません。先にご登録いただけますか。", en: "{name}. I don't have a contact email yet. Shall we add it first?" },
  registerNow:  { ja: "登録する", en: "Add it now" },
  later:        { ja: "あとで", en: "Later" },
  askEmailFor:  { ja: "{name}さんですね。ご連絡先のメールアドレスを教えてください。", en: "{name}. Your contact email, please." },
  askEmail:     { ja: "ご連絡先のメールアドレスを教えてください。", en: "Your contact email, please." },
  askNewEmail:  { ja: "新しいメールアドレスを教えてください。", en: "The new email address, please." },
  emailLabel:   { ja: "メール", en: "Email" },
  badEmail:     { ja: "そのアドレスは読み取れませんでした。もう一度どうぞ。", en: "I couldn't read that address. Once more, please." },
  confirmEmail: { ja: "{email} でよろしいですか。", en: "{email}, is that right?" },
  yes:          { ja: "はい", en: "Yes" },
  no:           { ja: "いいえ", en: "No" },
  fixEmail:     { ja: "直す", en: "Fix it" },
  emailSaved:   { ja: "帳面に書きとめました。", en: "It's in my book." },
  siblingsUpdated: { ja: "{names}も同じご連絡先にしておきます。", en: "Brothers and sisters get the same address." },
  contactOnFile:{ ja: "{name}さんのご連絡先は {email} です。", en: "{name}'s contact email is {email}." },
  keepEmail:    { ja: "このまま", en: "That's right" },
  changeEmail:  { ja: "変更する", en: "Change it" },
  anySiblings:  { ja: "ほかにも、当教室に通っているお子さんはいらっしゃいますか。", en: "Any other children at the school?" },
  anyMoreSiblings: { ja: "ほかにもいらっしゃいますか。", en: "Any others?" },
  siblingPin:   { ja: "そのお子さんのPINを教えてください。", en: "That child's PIN, please." },
  sameStudent:  { ja: "それは{name}さんのPINです。ほかのお子さんのPINをどうぞ。", en: "That's {name}'s PIN. The other child's, please." },
  siblingLinked:{ ja: "{name}さんも同じご連絡先で登録しました。", en: "{name} is registered with the same contact." },

  // Confirming the email from the inbox
  verifySent:   { ja: "確認のメールをお送りしました。メールの「メールアドレスを確認する」から、確認をお願いします。", en: "I've sent a confirmation email. Please open it and tap the button inside." },
  verifySpam:   { ja: "届かないときは、迷惑メールのフォルダもご覧ください。", en: "If it doesn't arrive, please check the spam folder." },
  verifyFrom:   { ja: "確認メールは bryans.english@wixsiteautomations.com から届きます。携帯会社のメールをお使いで届かない場合は、このアドレスからのメールを受信できるよう設定してください。", en: "The email comes from bryans.english@wixsiteautomations.com. If you use phone-carrier mail and it doesn't arrive, please allow mail from that address." },
  verifyPending:{ ja: "確認のメールは、さきほどお送りしています。そちらからお願いします。", en: "A confirmation email went out a moment ago. Please use that one." },
  verifyLimited:{ ja: "確認のメールは少し前にお送りしています。届かない場合は、しばらくしてからもう一度どうぞ。", en: "I sent one a little while ago. If it doesn't arrive, please try again later." },
  verifyFailed: { ja: "確認のメールをうまくお送りできませんでした。あとで「はじめに・ご登録」から、もう一度お送りできます。", en: "I couldn't send the confirmation email. You can send it again later from \"Start here: register\"." },
  contactUnverified: { ja: "{name}さんのご連絡先は {email} です。メールでの確認がまだ済んでいません。", en: "{name}'s contact email is {email}. It hasn't been confirmed by email yet." },
  resendVerify: { ja: "確認メールをもう一度送る", en: "Send the confirmation again" },
  alreadyVerified: { ja: "このアドレスは、もう確認が済んでいます。", en: "That address is already confirmed." },
  confirmIntro: { ja: "メールアドレスの確認ですね。下の「確認する」を押してください。", en: "Confirming your email address. Please tap the button below." },
  confirmButton:{ ja: "確認する", en: "Confirm" },
  confirmDone:  { ja: "確認できました。ありがとうございます。これでご連絡先の登録は完了です。", en: "Confirmed. Thank you. Your contact details are complete." },
  confirmOld:   { ja: "このリンクは、もう使えません。新しい確認メールが届いている場合は、そちらからどうぞ。", en: "This link no longer works. If a newer email arrived, please use that one." },
  confirmExpired: { ja: "このリンクは期限が切れています。「はじめに・ご登録」から、確認メールをもう一度お送りできます。", en: "This link has expired. You can send a new one from \"Start here: register\"." },
  confirmBad:   { ja: "このリンクは読み取れませんでした。メールのボタンから、もう一度開いてください。", en: "I couldn't read this link. Please open it again from the button in the email." },

  // Private comments
  commentAsk:   { ja: "ブライアン先生へのご意見やご要望があれば、どうぞ。先生だけが読みます。", en: "Any comments or requests for Bryan? Only he reads them." },
  commentLabel: { ja: "ご意見", en: "Comment" },
  send:         { ja: "渡す", en: "Send" },
  nothing:      { ja: "特になし", en: "Nothing" },
  allSet:       { ja: "以上で承りました。", en: "That's all noted." },
  commentThanks:{ ja: "お預かりしました。ブライアン先生にお渡しします。", en: "I'll pass it to Bryan." },

  // Drop-off and pickup (today)
  noteWhat:     { ja: "{name}さんですね。今日はどうなさいましたか。", en: "{name}. What's happening today?" },
  noteKinds: [
    { key: "lateArrival", ja: "遅れて到着します", en: "Arriving late" },
    { key: "latePickup",  ja: "お迎えが遅れます", en: "Picking up late" },
    { key: "earlyPickup", ja: "早めにお迎えに行きます", en: "Picking up early" }
  ],
  noteHowLate:  { ja: "どのくらい遅れそうですか。", en: "About how late?" },
  noteHowEarly: { ja: "どのくらい早くいらっしゃいますか。", en: "About how early?" },
  noteMinutes: [
    { key: "10", ja: "10分ほど", en: "About 10 min" },
    { key: "20", ja: "20分ほど", en: "About 20 min" },
    { key: "30", ja: "30分以上", en: "30 min or more" }
  ],
  notePassed:   { ja: "承りました。ブライアン先生にお伝えします。受付番号は {receipt} です。", en: "Noted. I'll let Bryan know. Receipt {receipt}." },
  noteNoLesson: { ja: "今日は{name}さんのレッスンの日ではないようですが、そのままお伝えしておきます。", en: "Today isn't {name}'s usual lesson day, but I'll pass it on." },

  // Ask Bryan (questions, leaving, complaints)
  askWhat:      { ja: "{name}さんですね。どのようなことでしょう。退会のご相談やご意見も、こちらからどうぞ。先生だけが読みます。", en: "{name}. What would you like to tell Bryan? Leaving the school or a complaint, too. Only he reads it." },
  askLabel:     { ja: "ご用件", en: "Message" },
  askThanks:    { ja: "お預かりしました。ブライアン先生にお渡しします。受付番号は {receipt} です。", en: "I'll pass it to Bryan. Receipt {receipt}." },

  // Makeup lessons (振替)
  makeupWhich:  { ja: "{name}さんですね。どのレッスンの振替でしょう。", en: "{name}. Which lesson is the makeup for?" },
  makeupEarlier:{ ja: "以前のレッスン", en: "An earlier lesson" },
  makeupPref:   { ja: "振替のご希望はどちらですか。", en: "When would suit you?" },
  makeupPrefs: [
    { key: "saturday", ja: "土曜の午前", en: "Saturday morning" },
    { key: "weekday",  ja: "平日", en: "A weekday" },
    { key: "any",      ja: "どちらでも", en: "Either" }
  ],
  makeupNote:   { ja: "ご都合の悪い曜日や時間があれば、どうぞ。", en: "Any days or times that don't work? (optional)" },
  makeupDone:   { ja: "承りました。ブライアン先生が日程を調整して、ご連絡します。受付番号は {receipt} です。", en: "Noted. Bryan will arrange a time and get back to you. Receipt {receipt}." },

  // Meetings (面談)
  meetingDay:   { ja: "{name}さんですね。ご希望の日をお選びください。", en: "{name}. Which day would you like?" },
  meetingMoreDays: { ja: "その先の日です。", en: "Later days." },
  meetingOpen:  { ja: "{n}枠", en: "{n} open" },
  meetingTime:  { ja: "{date}ですね。ご希望の時間をお選びください。", en: "{date}. Which time?" },
  meetingNote:  { ja: "お話ししたいことがあれば、どうぞ。", en: "Anything you'd like to talk about? (optional)" },
  meetingNone:  { ja: "あいにく、いまお取りできる時間がありません。ご質問から先生にお伝えください。", en: "Sorry, there are no open times right now. Please send Bryan a note from Question." },
  meetingTaken: { ja: "その時間は、ちょうど埋まってしまいました。別の時間をどうぞ。", en: "That time was just taken. Please choose another." },
  meetingDone:  { ja: "{date} {time}でご希望を承りました。ブライアン先生が確認して、ご連絡します。受付番号は {receipt} です。", en: "Requested for {date} at {time}. Bryan will check and confirm. Receipt {receipt}." },
  emailedRequest: { ja: "受付のメールをお送りしました。", en: "A confirmation email is on its way." },

  // Absence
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
