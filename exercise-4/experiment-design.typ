#import "authors.typ": authors

#let title_text = "Experiment Design"

#set document(
  title: title_text,
  author: authors.map(author => author.name),
  // description: "Short abstract shown in PDF viewers",
  // keywords: ("typst", "ebe"),
  // auto = compile time; or datetime(year: 2026, month: 11, day: 2); or none
  date: auto,
)


#set page(
  header: [
    #set text(9pt)
    #authors.map(a => a.name).join(" · ")
    #h(1fr)
    #title_text
  ],
  numbering: "1",
)

#set text(lang: "de", region: "DE")  // sets the PDF's language tag too
#show link: it => underline(text(fill: rgb("#1a5fb4"), it))

#show title: set align(center)
#title()

#align(center, grid(
  columns: authors.len(),
  column-gutter: 3em,
  ..authors.map(a => [
    *#a.name* \
    #a.id \
    #link("mailto:" + a.email, a.email)
  ]),
))

// #emph[
//   - Sie haben eine Technik zur Reduktion von Cybersickness konzipiert und wollen nun Ihre Idee evaluieren.
//   - Nun sollen Sie sich ein Experiment überlegen, in dem Sie Ihre Technik empirisch untersuchen.
//     - Was ist Ihre aus der Forschungslücke  resultierende Forschungsfrage oder Hypothese?
//     - Was für ein Experiment würden Sie durchführen, um die Forschungsfrage zu  beantworten? Between-subject oder  Within-subject oder Quasi-Experiment? Begründen  Sie Ihre Entscheidung
//     - Welche unabhängigen Variablen hat Ihr   Experiment?  Gibt es Level und wenn ja, welche?
//     - Welche abhängigen Variablen hat Ihr Experiment?
//     - Welche Messinstrumente würden Sie verwenden?
//     - Beschreiben Sie textuell und bebildert, wie Ihr Apparatur (bspw. 2 Varianten Ihres Prototyps) aussehen wird und präsentieren Sie anhand von Screenshots den aktuellen Stand Ihrer Implementierung.
//   - Diese Aufgabe ist bereits Teil des finalen Projekts. Er wird daher nicht als Übung bewertet. Im Seminar am 11.12. ist Ihr Experiment Design jedoch Voraussetzung für die Seminaraufgabe.
// ]


// // sind vehicle motion cues ein restframe, dass einen in der echten Welt verankert?
// Reduziert eine angepasste Version des reverse optical flow nach Vorbild der Vehicle Motion Cues die Cybersickness in VR.

In unserem Experiment soll erforscht werden, ob eine angepasste Version des Reverse Optical Flow nach Vorbild der Vehicle Motion Cues die Cybersickness in Virtual Reality (VR) verringern kann.

/*
Unabhängige Variablen:
- An/Aus der Minderungsmaßnahme
- Kopfbewegung?

Abhängige Variablen:
- Stärke der Übelkeit/Cybersickness Empfindung
- Qualitatives Feedback
*/

Um dies herauszufinden, wird Probanden ein VR-Headset aufgesetzt, und sie durchfliegen in einer virtuellen Welt eine Szene. Der Flugpfad und die Szene sind fest kontrollierte Variablen in jedem Versuchsdurchlauf für jeden Probanden. Dieser Durchflug wird einmal mit der untersuchten Minderungsmaßnahme und einmal ohne sie durchgeführt. Dabei ist die Empfindung der Cybersickness die abhängige Variable und der Einsatz der Minderungsmaßnahme gegen Cybersickness die unabhängige Variable.

#figure(
  image("ExperimentDesign-Dev-Preview.png", width: 100%),
  caption: [Aktueller Stand der Implementierung: Durchflug durch die virtuelle Landschaft mit eingeblendeten Punkten als Motion Cues],
) <prototyp>

Nach jedem Durchlauf werden Probanden qualitativ nach ihrer Empfindung und Wahrnehmung befragt, um etwaige Lücken im Forschungsdesign aufzudecken.

Das Experiment ist als Within-Subject-Experiment gestaltet, sodass Probanden sowohl die Version mit den Motion Cues als auch die Version ohne sie nutzen. Dies hat den Vorteil, dass die Probandengruppe kleiner sein kann, was in Anbetracht des kurzen Experimentzeitraums und der begrenzten Ressourcen von Vorteil ist.

// Dicke Wörter aber dazu sind Übungen ja da um sowas zu üben
Um beim Within-Subject-Design eine Konfundierung des Lern- und Müdigkeitseffekts mit dem Effekt der Motion Cues zu verhindern, startet die erste Hälfte der Probanden mit eingeschalteten Motion Cues und die andere Hälfte mit ausgeschalteten. Damit sollten sich die Effekte von Lernen und Müdigkeit ausbalancieren.

Zusätzlich wird das Experiment als True-Experiment durchgeführt, um möglichst alle Variablen kontrollieren zu können. Da es ein Experiment mit menschlichen Probanden ist, werden nicht alle Variablen, u. a. Verhalten, Erfahrung, Alter und Geschlecht, ausgeschlossen werden können. Daher ist es wichtig, dass durch das True-Experiment-Design weitere Nebeneffekte ausgeschlossen werden können, um bessere Erkenntnisse zu gewinnen.

Zur Erfassung der Cybersickness werden zwei Fragebögen angewandt. Während eines Durchlaufs wird alle 30 Sekunden die Fast Motion Sickness Scale (FMS) abgefragt, um auf die Empfindung der Probanden reagieren zu können und ggf. bei Übelkeit das Experiment abzubrechen, damit Probanden nicht geschadet wird.
Nach einem Durchlauf werden Probanden mit dem Cybersickness-in-Virtual-Reality-Fragebogen (CSQ-VR) befragt, um im Vergleich zu den Momentaufnahmen der FMS rückblickende Einschätzungen der Probanden zu bekommen. Diese sind für Cybersickness-Experimente übliche Fragebögen, was die Ergebnisse mit anderen Studien vergleichbar macht.


/*
Notizen Seminar Freitag 11. Dezember 2026

Level hinzufügen
2x2 level -> 4 condition
Conditions -> Level
Ablenkung einschränken ? Konzentration auf andere Aufgaben reduziert Cybnersickness
Kein Kopf bewegen ist eher 3D Kino und keine VR.
Vorher klarstellen, dass alle 30 sekunden gefragt wird.
Sagen, dass das Experiment jederzeit abgebrochen werden kann.
Nicht mehrere Tage testen aber mindestens 5 minuten Pause zwischen den Versuchen.
Post und Pre befragung um den Unterschied zu messen.
Vielleicht fragen wie müde, satt etc sich Probanden fühlen
Setup beschreiben: Sitzen oder Stehen?
Zu wenig Bewegung wird einem nicht schlecht.
Kein floor oder Ceiling Effekt verursachen.
Reihenfolge der Conditions.

10-15 Probanden brauchen wir
*/
== Studienablauf
+ Proband wird über Ablauf informiereren
  - CSQ-VR vor und nach jeder Condition befragt
  - FMS Fragebogen alle 30s
  - Abbrechen zu jeder Zeit ist möglich
  - Über weiteren Ablauf aufklären (siehe folgend)
  - Fragen ob sich Proband in der Lage fühlt das Experiment durchzuführen
  - Fragen nach einschränkenden Erkrankungen etc.
  - Information über freie Kopfbewegung
+ Proband setzt sich hin
+ Übergabe des VR-Headsets, aufsetzen eventuell Hilfe anbieten und einstellen
+ Fragen ob alles sitzt und gestartet werden kann, fragen ob frei bewegbar ist
+ Starten des virtuellen Flugs mit der ersten Condition
+ Alle 30s FMS abfragen
+ Beendigung von der ersten Experiment-Condition
+ CSQ-VR Fragebogen
+ Mindestens 5 Minuten Pause
+ Proband setzt sich hin
+ Übergabe des VR-Headsets, aufsetzen eventuell Hilfe anbieten und einstellen
+ Fragen ob alles sitzt und gestartet werden kann, fragen ob frei bewegbar ist
+ Starten des virtuellen Flugs mit der zweiten Condition
+ Alle 30s FMS abfragen
+ Beendigung von der zweiten Experiment-Condition
+ CSQ-VR Fragebogen
+ Offene qualitative Befragung nach Erfahrung
+ Danken für Teilnahme
