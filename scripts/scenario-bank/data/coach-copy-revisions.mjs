// Reviewed clarity corrections. IDs, grading and scenario metadata stay fixed.
export const coachCopyRevisions = [
  ['coach_gold_039', 'situation', {
    hr: 'Na treningu vaša ekipa uspješno izvodi uvježbane akcije 6 na 5 protiv pet pasivnih braniča koji se uvijek pomiču na isti način. U utakmici napadači nastavljaju unaprijed zadanu akciju i kada obrana ranijim pomicanjem zatvori planirani prostor. Ne prilagođavaju odluku stvarnoj reakciji obrane.',
    en: 'In training, your team successfully executes rehearsed 6v5 patterns against five passive defenders who always move in the same way. In matches, the attackers continue the planned pattern even when the defence shifts earlier and closes the intended space. They do not adapt their decision to the actual defensive response.',
    de: 'Im Training führt eure Mannschaft eingeübte Abläufe mit sechs Angreifern gegen fünf passive Verteidiger erfolgreich aus, wobei sich die Verteidiger immer gleich bewegen. Im Spiel setzen die Angreifer den geplanten Ablauf fort, auch wenn die Abwehr früher verschiebt und den vorgesehenen Raum schließt. Sie passen ihre Entscheidung nicht an die tatsächliche Reaktion der Abwehr an.',
  }],
  ['coach_gold_014', 'answers.1.text', {
    hr: 'Postavi središnjeg braniča ispred pivota samo ako može zatvoriti prijem, a suigrač pokriva prostor iza njega i dodavanje pivotu preko obrane',
    en: 'Place the central defender in front of the pivot only if he can deny the catch and a teammate covers the space behind him and the lob pass to the pivot',
    de: 'Den zentralen Verteidiger nur dann vor den Kreisläufer stellen, wenn er die Annahme verhindern kann und ein Mitspieler den Raum hinter ihm sowie das Zuspiel über die Abwehr zum Kreis absichert',
  }],
  ['coach_gold_020', 'situation', {
    hr: 'Na treningu vaše U13 ekipe uvježbavate otvorenu obranu 3:3. Sva tri prednja braniča prate loptu. Dvojica se više puta nađu uz istog napadača, a daleki vanjski prima loptu sam.',
    en: 'During a training session with your U13 team, you are practising an open 3:3 defence. All three front defenders follow the ball. Two repeatedly end up on the same attacker while the far backcourt player receives alone.',
    de: 'Im Training eurer U13 übt ihr eine offene 3:3-Abwehr. Alle drei vorderen Verteidiger folgen dem Ball. Zwei stehen wiederholt beim selben Angreifer, während der ferne Rückraum frei fängt.',
  }],
  ['coach_gold_046', 'answers.0.text', {
    hr: 'U igri 3 na 3 traži da polubranitelj najavi predaju dok se pivot približava susjednom obrambenom prostoru, prije nego što prijeđe liniju njegova tijela; bod za obranu vrijedi samo ako je poziv stigao na vrijeme i suigrač potvrdio preuzimanje',
    en: 'In 3v3, require the half defender to call the handover as the pivot approaches the neighbouring defensive zone, before the pivot crosses the defender’s body line; award the defensive point only if the call is timely and the teammate confirms taking over',
    de: 'Im 3 gegen 3 soll der Halbverteidiger die Übergabe ankündigen, sobald sich der Kreisläufer dem benachbarten Abwehrraum nähert, bevor er die Körperlinie des Verteidigers kreuzt; der Abwehrpunkt zählt nur bei rechtzeitigem Ruf und bestätigter Übernahme durch den Mitspieler',
  }],
  ['coach_gold_051', 'situation', {
    hr: 'U tri analizirane utakmice protivnik nakon vlastitog pogotka postavlja obranu 5:1. Kada izgubi posjed jer mu suparnički vratar obrani i uhvati šut ili zbog vlastite tehničke pogreške, povlači se u 6:0. Za uputu prije utakmice imaš 90 sekundi.',
    en: 'Across three analysed matches, the opponent sets up in 5:1 after scoring. When it loses possession because the other team’s goalkeeper saves and holds its shot, or because of its own technical error, it retreats into 6:0. You have 90 seconds for the pre-match briefing.',
    de: 'In drei analysierten Spielen stellt der Gegner nach einem eigenen Tor eine 5:1-Abwehr. Verliert er den Ball, weil der Torwart der anderen Mannschaft seinen Wurf hält und sichert oder weil ihm ein technischer Fehler unterläuft, zieht er sich ins 6:0 zurück. Du hast 90 Sekunden für die Spielbesprechung.',
  }],
  ['coach_gold_060', 'answers.0.text', {
    hr: 'Odvoji obrasce prema obrambenom sustavu i stanju rezultata, procijeni važnost svake snimke prema planu sljedeće utakmice i označi zaključke koji se temelje samo na pobjedama ili samo na jednoj utakmici protiv 5:1',
    en: 'Separate patterns by defensive structure and score state, assess each recording’s relevance to the next match plan, and flag conclusions based only on wins or on the single match against 5:1',
    de: 'Muster nach Abwehrsystem und Spielstand trennen, die Bedeutung jeder Aufnahme für den nächsten Spielplan prüfen und Schlüsse kennzeichnen, die nur auf Siegen oder auf dem einzigen Spiel gegen 5:1 beruhen',
  }],
];

export function applyCoachCopyRevisions(rows) {
  for (const [id, path, translations] of coachCopyRevisions) {
    const row = rows.find(item => item.id === id);
    if (!row) throw new Error(`Missing coach scenario: ${id}`);
    const target = path.split('.').reduce((value, key) => value?.[key], row);
    if (!target) throw new Error(`Missing coach text: ${id}.${path}`);
    Object.assign(target, translations);
  }
}
