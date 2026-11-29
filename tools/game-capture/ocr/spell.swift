import AppKit
// usage: spell < lignes ; écrit, pour chaque ligne, les mots inconnus du dictionnaire français (séparés par \t)
let sc = NSSpellChecker.shared
_ = sc.setLanguage("fr")
while let line = readLine() {
    var bad: [String] = []
    let ns = line as NSString
    var start = 0
    while start < ns.length {
        let r = sc.checkSpelling(of: line, startingAt: start, language: "fr", wrap: false, inSpellDocumentWithTag: 0, wordCount: nil)
        if r.location == NSNotFound || r.length == 0 { break }
        bad.append(ns.substring(with: r)); start = r.location + r.length
    }
    print(bad.joined(separator: "\t"))
}
