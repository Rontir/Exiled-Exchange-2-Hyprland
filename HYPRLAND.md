# Exiled Exchange 2 na Hyprlandzie

Nieoficjalny fork wersji 1.0.101. Testowany na Hyprlandzie 0.57.2 z oknem
Wine pod XWaylandem w rozdzielczości 3840 × 2160. Integracja wymaga
obsługi Lua przez IPC Hyprlanda. Przy braku obsługi aplikacja wraca
do standardowego trybu X11.

## Obsługa

Zamknij oficjalną wersję, żeby obie aplikacje nie rejestrowały tych
samych skrótów. Pobierz [AppImage i SHA256SUMS](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/releases/tag/v1.0.101-hyprland.2)
do jednego katalogu. Sprawdź sumę poleceniem `sha256sum -c SHA256SUMS`.
Po wyniku `OK` nadaj plikowi uprawnienia do uruchamiania i uruchom go.

```sh
chmod +x Exiled-Exchange-2-Hyprland-1.0.101-hyprland.2-x86_64.AppImage
./Exiled-Exchange-2-Hyprland-1.0.101-hyprland.2-x86_64.AppImage --sandbox
```

Jeśli użyłeś instalatora z repozytorium, wybierz **Exiled Exchange 2 Hyprland** z menu aplikacji.

| Domyślny skrót | Działanie |
| --- | --- |
| Ctrl+D | Szybka wycena. Puść Ctrl i kliknij filtr. |
| Ctrl+Alt+D | Wycena z ustawieniami wyszukiwania dla trybu przypiętego. |
| Esc | Zamknięcie panelu i powrót do gry. |
| Shift+Spacja | Menu nakładki i ustawienia. |

Od wydania `hyprland.2` możesz wyceniać nagrody w oknie Ritual bez
przesuwania postaci w prawo. Hyprland przechwytuje Ctrl+D i Ctrl+Alt+D,
a samo D nadal służy do ruchu.

Oba tryby wyceny od razu przejmują mysz. Po otwarciu panelu możesz
zmienić kilka filtrów bez przytrzymywania klawiszy. Domyślnie kliknięcie
w tło zamyka panel. Zmienia to opcja zamykania po kliknięciu w tło.

## Budowanie i instalacja

W katalogu głównym repozytorium wykonaj poniższe polecenia. Do budowania
potrzebujesz Node.js, npm i środowiska Linux z obsługą AppImage.

```sh
npm ci --prefix renderer
npm ci --prefix main
npm run build --prefix renderer
npm run build --prefix main
npm run package --prefix main -- --linux AppImage --publish never
npm run install:hyprland --prefix main
```

Instalator zapisuje plik w `~/Applications/Exiled-Exchange-2-Hyprland.AppImage`
i dodaje osobny wpis w menu. Przy pierwszej instalacji kopiuje ustawienia
z oficjalnej wersji, jeśli są dostępne. Domyślne tło zmienia na przezroczyste.
Przy kolejnych instalacjach zachowuje profil forka w
`${XDG_CONFIG_HOME:-$HOME/.config}/exiled-exchange-2-hyprland`.
Po aktualizacji zamknij działającą wersję z ikony w zasobniku i uruchom
ją ponownie. Automatyczne aktualizacje z oficjalnych wydań są wyłączone.

## Sprawdzenie po zmianach

1. Najedź na przedmiot w ekwipunku, naciśnij Ctrl+D i puść oba klawisze.
2. Przesuń kursor na panel. Zaznacz dwie statystyki i sprawdź licznik.
3. Naciśnij Esc. Powtórz próbę po drugiej stronie ekranu i z Ctrl+Alt+D.
4. Przełącz pulpit przy otwartej wycenie. Panel powinien zniknąć,
   a po powrocie do gry skróty powinny znów działać.
5. Przy sterowaniu WASD sprawdź w bezpiecznym miejscu, czy samo D
   przesuwa postać w prawo. Ctrl+D i Ctrl+Alt+D nie powinny jej ruszać,
   nawet po przytrzymaniu skrótu lub gdy pod kursorem nie ma przedmiotu.
   W oknie nagród Ritual sprawdź, czy po wycenie nadal widzisz ofertę.

Gdy gra jest aktywna, polecenie `hyprctl binds` powinno pokazać wpisy
`Exiled Exchange 2 price check` dla domyślnych skrótów. Hyprland
przechwytuje kombinacje z klawiszami WASD przed przekazaniem ich do
XWaylanda. Po zmianie aktywnego okna aplikacja usuwa te wpisy.

Jeśli panel jest widoczny, ale nie reaguje, sprawdź w `hyprctl clients`,
czy okno klasy `exiled-exchange-2-hyprland` ma `focusHistoryID: 0`
podczas wyceny. Możesz do tego użyć drugiego terminala z opóźnieniem
(`sleep 5 && hyprctl clients`), żeby odczyt nie zmienił aktywnego okna.
Opcja `--no-hyprland` pozwala uruchomić aplikację bez integracji Lua.
