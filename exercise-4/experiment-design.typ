#import "authors.typ": authors


#set document(
  title: "Experiment Design",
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
    Projektskizze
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

#emph[
  - Sie haben eine Technik zur Reduktion von Cybersickness konzipiert und wollen nun Ihre Idee evaluieren.
  - Nun sollen Sie sich ein Experiment überlegen, in dem Sie Ihre Technik empirisch untersuchen.
    - Was ist Ihre aus der Forschungslücke  resultierende Forschungsfrage oder Hypothese?
    - Was für ein Experiment würden Sie   durchführen, um die Forschungsfrage zu  beantworten? Between-subject oder  Within-subject oder Quasi-Experiment? Begründen  Sie Ihre Entscheidung
    - Welche unabhängigen Variablen hat Ihr   Experiment?  Gibt es Level und wenn ja, welche?
    - Welche abhängigen Variablen hat Ihr Experiment?
    - Welche Messinstrumente würden Sie verwenden?
    - Beschreiben Sie textuell und bebildert, wie Ihr Apparatur (bspw. 2 Varianten Ihres Prototyps) aussehen wird und präsentieren Sie anhand von Screenshots den aktuellen Stand Ihrer Implementierung.
  - Diese Aufgabe ist bereits Teil des finalen Projekts. Er wird daher nicht als Übung bewertet. Im Seminar am 11.12. ist Ihr Experiment Design jedoch Voraussetzung für die Seminaraufgabe.
]
