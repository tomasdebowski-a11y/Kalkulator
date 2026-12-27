import SwiftUI

@main
struct KalkulatorApp: App {
    var body: some Scene {
        WindowGroup { Obrazovka().ignoresSafeArea() }
    }
}

/// Celá obrazovka aplikace: stejné stránky kalkulátoru jako na webu, uložené přímo v aplikaci.
struct Obrazovka: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> KalkulatorVC { KalkulatorVC() }
    func updateUIViewController(_ vc: KalkulatorVC, context: Context) {}
}
