/* BrAtUkA's card: the credit row at the foot of Semwise's Settings, picked up. A port of the app's own (Flutter):
   card_body.dart is how it moves, card_face.dart how it looks, credit_card.dart how it is held. The row lifts off the
   page and becomes a card in the middle of the screen; it gives where it is pressed, spins when it is flicked, turns over
   at a tap, leans as the phone does, and is thrown or pulled away to put it back.
   One drawing from the row (open 0) to the card (open 1), never two that have to match. Everything a hand does sets where
   a spring is or where it is pulled to; nothing is ever set back at a fixed pace, so whatever it was doing carries on.
   Held differently here than in the app (26 Dec 2026): a drag that starts across spins it, any other carries it, both ways
   at once, and it hangs from the point it was taken by. Which side is up is settled when it is taken: worked out again
   from the last answer on every move, as the app does, it wound itself up once the hand was 1300 px away.
   Needs a/sky.js.   <div class="bc"></div> becomes the row. */
(() => {
  const NAME = 'M1.89 0V-19.44H9.6Q11.57 -19.44 12.83 -18.65Q14.09 -17.86 14.71 -16.63Q15.32 -15.4 15.32 -14.09Q15.32 -12.49 14.56 -11.37Q13.8 -10.25 12.49 -9.86V-10.53Q14.32 -10.11 15.28 -8.79Q16.23 -7.47 16.23 -5.78Q16.23 -4.05 15.57 -2.75Q14.9 -1.46 13.6 -0.73Q12.3 0 10.38 0ZM5.18 -3.06H9.98Q10.83 -3.06 11.5 -3.41Q12.18 -3.75 12.56 -4.38Q12.95 -5.01 12.95 -5.87Q12.95 -6.66 12.61 -7.28Q12.27 -7.9 11.62 -8.27Q10.98 -8.64 10.07 -8.64H5.18ZM5.18 -11.68H9.56Q10.26 -11.68 10.81 -11.95Q11.37 -12.22 11.69 -12.74Q12.02 -13.27 12.02 -14.04Q12.02 -15.05 11.37 -15.73Q10.72 -16.4 9.56 -16.4H5.18ZM19.43 0V-14.58H22.3V-11.03L21.95 -11.49Q22.22 -12.22 22.67 -12.82Q23.13 -13.42 23.76 -13.81Q24.3 -14.18 24.96 -14.38Q25.61 -14.59 26.3 -14.64Q26.99 -14.69 27.63 -14.58V-11.54Q26.99 -11.73 26.14 -11.66Q25.3 -11.6 24.62 -11.19Q23.95 -10.83 23.52 -10.26Q23.1 -9.69 22.9 -8.97Q22.69 -8.25 22.69 -7.41V0ZM29.35 0 35.48 -19.44H40.24L46.37 0H43.03L37.46 -17.44H38.19L32.7 0ZM32.77 -4.21V-7.25H42.97V-4.21ZM57.31 0Q55.86 0.27 54.48 0.24Q53.1 0.2 52 -0.28Q50.91 -0.76 50.34 -1.8Q49.84 -2.74 49.82 -3.73Q49.79 -4.71 49.79 -5.95V-18.63H53.03V-6.14Q53.03 -5.26 53.05 -4.6Q53.07 -3.94 53.33 -3.52Q53.81 -2.71 54.88 -2.62Q55.95 -2.52 57.31 -2.73ZM47.14 -12.03V-14.58H57.31V-12.03ZM68.78 0.4Q66.46 0.4 64.7 -0.54Q62.94 -1.48 61.95 -3.2Q60.95 -4.91 60.95 -7.22V-19.41L64.25 -19.44V-7.3Q64.25 -6.21 64.62 -5.35Q64.99 -4.48 65.63 -3.88Q66.26 -3.28 67.08 -2.97Q67.91 -2.66 68.78 -2.66Q69.69 -2.66 70.51 -2.98Q71.32 -3.29 71.96 -3.89Q72.59 -4.5 72.96 -5.36Q73.32 -6.22 73.32 -7.3V-19.44H76.61V-7.22Q76.61 -4.91 75.62 -3.2Q74.63 -1.48 72.87 -0.54Q71.11 0.4 68.78 0.4ZM80.87 0 80.89 -19.44H84.19V-7.56L89.52 -14.58H93.58L87.93 -7.29L94.07 0H89.76L84.19 -7.02V0ZM94.57 0 100.7 -19.44H105.47L111.59 0H108.25L102.68 -17.44H103.41L97.92 0ZM97.99 -4.21V-7.25H108.19V-4.21Z', BY = 'M0.88 0V-9H2.06L5.32 -2.23L8.56 -9H9.76V-0.01H8.52V-6.16L5.61 0H5.02L2.11 -6.16V0ZM13.41 0.19Q12.66 0.19 12.16 -0.09Q11.65 -0.37 11.39 -0.83Q11.13 -1.29 11.13 -1.84Q11.13 -2.35 11.31 -2.74Q11.49 -3.12 11.85 -3.4Q12.21 -3.67 12.73 -3.84Q13.18 -3.97 13.74 -4.07Q14.31 -4.17 14.94 -4.26Q15.57 -4.34 16.19 -4.43L15.71 -4.17Q15.73 -4.96 15.38 -5.35Q15.03 -5.73 14.19 -5.73Q13.66 -5.73 13.21 -5.48Q12.77 -5.24 12.59 -4.67L11.38 -5.04Q11.63 -5.91 12.33 -6.43Q13.03 -6.94 14.2 -6.94Q15.11 -6.94 15.78 -6.63Q16.45 -6.32 16.76 -5.65Q16.93 -5.32 16.96 -4.95Q17 -4.58 17 -4.16V0H15.84V-1.54L16.07 -1.34Q15.65 -0.57 15 -0.19Q14.36 0.19 13.41 0.19ZM13.64 -0.88Q14.2 -0.88 14.6 -1.08Q15 -1.28 15.24 -1.58Q15.49 -1.89 15.56 -2.22Q15.67 -2.52 15.68 -2.89Q15.7 -3.27 15.7 -3.49L16.12 -3.34Q15.51 -3.24 15 -3.17Q14.49 -3.09 14.08 -3.02Q13.68 -2.95 13.36 -2.85Q13.09 -2.76 12.88 -2.62Q12.67 -2.49 12.55 -2.31Q12.43 -2.12 12.43 -1.85Q12.43 -1.59 12.56 -1.37Q12.69 -1.14 12.96 -1.01Q13.23 -0.88 13.64 -0.88ZM21.31 0.19Q20.36 0.19 19.68 -0.28Q18.99 -0.75 18.62 -1.56Q18.25 -2.37 18.25 -3.38Q18.25 -4.4 18.62 -5.2Q19 -6.01 19.69 -6.47Q20.38 -6.94 21.33 -6.94Q22.29 -6.94 22.94 -6.47Q23.59 -6.01 23.93 -5.2Q24.26 -4.39 24.26 -3.38Q24.26 -2.37 23.92 -1.56Q23.59 -0.76 22.93 -0.28Q22.27 0.19 21.31 0.19ZM21.49 -0.99Q22.13 -0.99 22.54 -1.3Q22.94 -1.61 23.13 -2.14Q23.32 -2.68 23.32 -3.38Q23.32 -4.08 23.13 -4.62Q22.94 -5.16 22.54 -5.46Q22.14 -5.76 21.53 -5.76Q20.88 -5.76 20.46 -5.44Q20.04 -5.12 19.84 -4.58Q19.64 -4.04 19.64 -3.38Q19.64 -2.71 19.84 -2.17Q20.04 -1.63 20.45 -1.31Q20.86 -0.99 21.49 -0.99ZM23.32 0V-4.86H23.17V-9H24.48V0ZM29.23 0.19Q28.22 0.19 27.46 -0.25Q26.7 -0.69 26.28 -1.48Q25.86 -2.27 25.86 -3.32Q25.86 -4.42 26.27 -5.24Q26.69 -6.05 27.43 -6.49Q28.18 -6.94 29.16 -6.94Q30.19 -6.94 30.92 -6.46Q31.64 -5.98 32 -5.1Q32.36 -4.22 32.29 -3.01H30.98V-3.48Q30.97 -4.66 30.53 -5.22Q30.1 -5.78 29.21 -5.78Q28.23 -5.78 27.74 -5.16Q27.24 -4.54 27.24 -3.38Q27.24 -2.26 27.74 -1.65Q28.23 -1.04 29.16 -1.04Q29.77 -1.04 30.22 -1.32Q30.67 -1.6 30.92 -2.12L32.2 -1.71Q31.81 -0.81 31.01 -0.31Q30.21 0.19 29.23 0.19ZM26.82 -3.01V-4.03H31.64V-3.01ZM39.36 0.19Q38.39 0.19 37.73 -0.28Q37.08 -0.76 36.74 -1.56Q36.4 -2.37 36.4 -3.38Q36.4 -4.39 36.73 -5.2Q37.07 -6.01 37.72 -6.47Q38.38 -6.94 39.33 -6.94Q40.28 -6.94 40.97 -6.47Q41.66 -6.01 42.04 -5.2Q42.41 -4.4 42.41 -3.38Q42.41 -2.37 42.04 -1.56Q41.67 -0.75 40.98 -0.28Q40.3 0.19 39.36 0.19ZM36.18 0V-9H37.49V-4.86H37.34V0ZM39.17 -0.99Q39.8 -0.99 40.21 -1.31Q40.62 -1.63 40.82 -2.17Q41.02 -2.71 41.02 -3.38Q41.02 -4.04 40.82 -4.58Q40.62 -5.12 40.2 -5.44Q39.78 -5.76 39.13 -5.76Q38.52 -5.76 38.12 -5.46Q37.73 -5.16 37.53 -4.62Q37.34 -4.08 37.34 -3.38Q37.34 -2.68 37.53 -2.14Q37.72 -1.61 38.12 -1.3Q38.53 -0.99 39.17 -0.99ZM44.28 3 45.59 -0.56 45.61 0.49 42.66 -6.75H44.02L46.23 -1.16H45.82L47.92 -6.75H49.25L45.52 3Z', SITE = 'M4.69 0.22Q3.57 0.22 2.81 -0.33Q2.04 -0.88 1.65 -1.81Q1.26 -2.75 1.26 -3.92Q1.26 -5.1 1.65 -6.03Q2.04 -6.97 2.79 -7.51Q3.55 -8.05 4.66 -8.05Q5.76 -8.05 6.56 -7.51Q7.37 -6.97 7.8 -6.04Q8.24 -5.1 8.24 -3.92Q8.24 -2.75 7.8 -1.81Q7.37 -0.87 6.58 -0.33Q5.79 0.22 4.69 0.22ZM1.01 0V-10.44H2.53V-5.63H2.36V0ZM4.48 -1.15Q5.21 -1.15 5.68 -1.52Q6.16 -1.89 6.39 -2.52Q6.63 -3.15 6.63 -3.92Q6.63 -4.69 6.39 -5.31Q6.16 -5.94 5.67 -6.31Q5.18 -6.68 4.43 -6.68Q3.72 -6.68 3.26 -6.33Q2.8 -5.98 2.58 -5.36Q2.36 -4.73 2.36 -3.92Q2.36 -3.11 2.57 -2.49Q2.79 -1.86 3.26 -1.51Q3.73 -1.15 4.48 -1.15ZM9.83 0V-7.83H11.18V-5.93L10.99 -6.18Q11.14 -6.55 11.37 -6.87Q11.6 -7.18 11.9 -7.39Q12.2 -7.61 12.57 -7.72Q12.93 -7.84 13.32 -7.87Q13.7 -7.9 14.06 -7.83V-6.41Q13.67 -6.51 13.21 -6.47Q12.74 -6.42 12.35 -6.17Q11.98 -5.93 11.76 -5.59Q11.55 -5.25 11.46 -4.83Q11.36 -4.42 11.36 -3.95V0ZM17.43 0.22Q16.56 0.22 15.97 -0.11Q15.38 -0.43 15.08 -0.96Q14.78 -1.49 14.78 -2.13Q14.78 -2.73 14.99 -3.18Q15.2 -3.62 15.62 -3.94Q16.03 -4.26 16.63 -4.45Q17.15 -4.6 17.81 -4.72Q18.47 -4.84 19.2 -4.94Q19.93 -5.04 20.65 -5.14L20.1 -4.84Q20.11 -5.76 19.71 -6.2Q19.31 -6.65 18.33 -6.65Q17.71 -6.65 17.2 -6.36Q16.68 -6.08 16.48 -5.42L15.07 -5.85Q15.36 -6.86 16.17 -7.45Q16.99 -8.05 18.34 -8.05Q19.39 -8.05 20.17 -7.69Q20.95 -7.33 21.32 -6.55Q21.5 -6.17 21.55 -5.74Q21.59 -5.31 21.59 -4.82V0H20.25V-1.79L20.51 -1.56Q20.02 -0.66 19.27 -0.22Q18.52 0.22 17.43 0.22ZM17.7 -1.02Q18.34 -1.02 18.81 -1.25Q19.27 -1.48 19.55 -1.83Q19.84 -2.19 19.92 -2.57Q20.05 -2.92 20.06 -3.36Q20.08 -3.79 20.08 -4.05L20.58 -3.87Q19.86 -3.76 19.27 -3.68Q18.68 -3.59 18.21 -3.51Q17.73 -3.42 17.36 -3.31Q17.05 -3.2 16.81 -3.04Q16.57 -2.89 16.42 -2.68Q16.28 -2.46 16.28 -2.15Q16.28 -1.84 16.44 -1.58Q16.59 -1.33 16.9 -1.17Q17.21 -1.02 17.7 -1.02ZM27.96 0Q27.22 0.15 26.51 0.12Q25.8 0.1 25.24 -0.15Q24.68 -0.41 24.4 -0.95Q24.14 -1.44 24.12 -1.94Q24.11 -2.44 24.11 -3.08V-10.01H25.63V-3.15Q25.63 -2.68 25.64 -2.33Q25.65 -1.99 25.79 -1.75Q26.05 -1.3 26.62 -1.24Q27.19 -1.17 27.96 -1.28ZM22.61 -6.61V-7.83H27.96V-6.61ZM32.55 0.21Q31.74 0.21 31.19 -0.05Q30.64 -0.31 30.29 -0.74Q29.95 -1.16 29.77 -1.66Q29.59 -2.16 29.52 -2.64Q29.46 -3.12 29.46 -3.48V-7.83H30.99V-3.98Q30.99 -3.52 31.07 -3.04Q31.15 -2.56 31.36 -2.15Q31.57 -1.73 31.96 -1.48Q32.35 -1.23 32.97 -1.23Q33.38 -1.23 33.74 -1.36Q34.1 -1.49 34.38 -1.79Q34.65 -2.09 34.8 -2.57Q34.96 -3.06 34.96 -3.76L35.9 -3.4Q35.9 -2.33 35.5 -1.52Q35.1 -0.7 34.36 -0.25Q33.61 0.21 32.55 0.21ZM35.14 0V-2.26H34.96V-7.83H36.49V0ZM38.51 0 38.52 -10.44H40.06V-4.06L43.13 -7.83H45.06L41.81 -3.92L45.39 0H43.33L40.06 -3.77V0ZM48.33 0.22Q47.46 0.22 46.87 -0.11Q46.28 -0.43 45.98 -0.96Q45.68 -1.49 45.68 -2.13Q45.68 -2.73 45.89 -3.18Q46.1 -3.62 46.52 -3.94Q46.93 -4.26 47.53 -4.45Q48.05 -4.6 48.71 -4.72Q49.37 -4.84 50.1 -4.94Q50.83 -5.04 51.55 -5.14L51 -4.84Q51.01 -5.76 50.61 -6.2Q50.21 -6.65 49.23 -6.65Q48.61 -6.65 48.1 -6.36Q47.58 -6.08 47.38 -5.42L45.96 -5.85Q46.25 -6.86 47.07 -7.45Q47.89 -8.05 49.24 -8.05Q50.29 -8.05 51.07 -7.69Q51.85 -7.33 52.21 -6.55Q52.4 -6.17 52.45 -5.74Q52.49 -5.31 52.49 -4.82V0H51.15V-1.79L51.41 -1.56Q50.92 -0.66 50.17 -0.22Q49.42 0.22 48.33 0.22ZM48.6 -1.02Q49.24 -1.02 49.71 -1.25Q50.17 -1.48 50.45 -1.83Q50.74 -2.19 50.82 -2.57Q50.95 -2.92 50.96 -3.36Q50.98 -3.79 50.98 -4.05L51.47 -3.87Q50.76 -3.76 50.17 -3.68Q49.58 -3.59 49.11 -3.51Q48.63 -3.42 48.26 -3.31Q47.95 -3.2 47.71 -3.04Q47.47 -2.89 47.32 -2.68Q47.18 -2.46 47.18 -2.15Q47.18 -1.84 47.34 -1.58Q47.49 -1.33 47.8 -1.17Q48.11 -1.02 48.6 -1.02ZM54.64 0V-1.6H56.24V0ZM61.64 0.22Q60.54 0.22 59.75 -0.33Q58.96 -0.87 58.53 -1.81Q58.09 -2.75 58.09 -3.92Q58.09 -5.1 58.53 -6.04Q58.96 -6.97 59.77 -7.51Q60.57 -8.05 61.67 -8.05Q62.78 -8.05 63.54 -7.51Q64.29 -6.97 64.68 -6.03Q65.07 -5.1 65.07 -3.92Q65.07 -2.75 64.68 -1.81Q64.29 -0.88 63.52 -0.33Q62.76 0.22 61.64 0.22ZM61.85 -1.15Q62.6 -1.15 63.07 -1.51Q63.54 -1.86 63.76 -2.49Q63.97 -3.11 63.97 -3.92Q63.97 -4.73 63.75 -5.36Q63.53 -5.98 63.07 -6.33Q62.61 -6.68 61.9 -6.68Q61.15 -6.68 60.66 -6.31Q60.17 -5.94 59.94 -5.31Q59.7 -4.69 59.7 -3.92Q59.7 -3.15 59.94 -2.52Q60.17 -1.89 60.65 -1.52Q61.12 -1.15 61.85 -1.15ZM63.97 0V-5.63H63.8V-10.44H65.32V0ZM70.83 0.22Q69.66 0.22 68.78 -0.29Q67.9 -0.8 67.41 -1.72Q66.92 -2.64 66.92 -3.85Q66.92 -5.13 67.4 -6.08Q67.88 -7.02 68.74 -7.53Q69.61 -8.05 70.75 -8.05Q71.95 -8.05 72.79 -7.49Q73.63 -6.94 74.05 -5.92Q74.46 -4.89 74.38 -3.49H72.86V-4.04Q72.85 -5.4 72.34 -6.05Q71.84 -6.71 70.81 -6.71Q69.67 -6.71 69.1 -5.99Q68.53 -5.27 68.53 -3.92Q68.53 -2.62 69.1 -1.92Q69.67 -1.21 70.75 -1.21Q71.46 -1.21 71.98 -1.53Q72.5 -1.86 72.79 -2.46L74.28 -1.99Q73.82 -0.94 72.89 -0.36Q71.96 0.22 70.83 0.22ZM68.03 -3.49V-4.67H73.62V-3.49ZM77.83 0 74.99 -7.83H76.52L78.6 -1.9L80.68 -7.83H82.21L79.37 0Z';                       // Manrope, traced: the name at 27 px, "Made by" at 12.5, the site at 14.5
  const MONO = 'M0.9 999.86C0.9 754.15 0.9 508.45 0.9 262.75C94.38 356.15 187.86 449.56 281.34 542.97C393.82 430.83 506.3 318.69 618.77 206.55C629.48 252.69 624.84 320.13 587.61 397.95C594.7 401.33 601.75 404.75 608.87 408.05C667.37 434.63 716.23 478.64 748.76 534.04C781.29 589.44 795.91 653.53 790.62 717.56C777.87 875.2 643.99 999.53 486.06 999.86C332.66 1000.18 179.31 999.86 25.78 999.86ZM487.29 502.65C416.83 574.22 346.38 645.79 275.92 717.35C226.37 667.98 176.81 618.61 127.25 569.24L127.25 873.33L481.5 873.33C606.92 873.08 691.89 766.55 664.35 644.37C646.76 566.31 569.24 503.67 487.29 502.65ZM0 160.94L0 0.61C112.75 -0.33 224.4 -0.13 336.01 0.85C405.25 1.46 471.81 17.55 530.06 58.19C553.52 74.38 573.44 95.16 588.63 119.28L277.55 436.92C184.23 343.83 92.34 252.61 0 160.94ZM127.25 127.83C126.56 129.42 234.09 219.34 277.47 259.37L405.37 135.73C317.19 123.27 214.54 131.7 127.25 127.79Z', GITHUB = 'M10.226 17.284C7.261 16.924 5.172 14.791 5.172 12.028C5.172 10.905 5.576 9.692 6.25 8.884C5.958 8.143 6.003 6.57 6.34 5.919C7.238 5.807 8.451 6.279 9.17 6.929C10.023 6.66 10.922 6.525 12.023 6.525C13.123 6.525 14.022 6.66 14.83 6.907C15.526 6.278 16.762 5.807 17.66 5.919C17.975 6.525 18.02 8.098 17.727 8.861C18.447 9.715 18.828 10.861 18.828 12.028C18.828 14.791 16.739 16.88 13.73 17.262C14.493 17.756 15.01 18.834 15.01 20.069L15.01 22.405C15.01 23.079 15.571 23.461 16.245 23.191C20.311 21.641 23.5 17.576 23.5 12.545C23.5 6.188 18.334 1 11.978 1C5.62 1 0.5 6.188 0.5 12.545C0.5 17.531 3.667 21.665 7.935 23.214C8.541 23.439 9.125 23.034 9.125 22.428L9.125 20.63A2.9 2.9 0 0 1 8.047 20.854C6.564 20.854 5.688 20.046 5.06 18.541C4.813 17.934 4.543 17.575 4.026 17.508C3.756 17.485 3.667 17.373 3.667 17.238C3.667 16.968 4.117 16.767 4.565 16.767C5.217 16.767 5.778 17.171 6.362 18.002C6.812 18.653 7.283 18.945 7.845 18.945C8.406 18.945 8.765 18.743 9.282 18.226C9.664 17.845 9.956 17.508 10.226 17.283';
  const ASPECT = 1.586, ROW = 96, WIDE = 400, NAME_W = 112.63, SITE_W = 82.5;
  const LINE = 27 * 1.25, UP = LINE * 1.066 / 1.366, BY_H = 12.5 * 1.3, BY_UP = BY_H * 1.066 / 1.366;      // the lines' heights, and how far down their baselines are
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), PI = Math.PI;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  // ── how it moves ──
  class Spring {                                          // pace: radians a second; give: under 1 it passes its place and returns
    constructor(pace, give) { this.pace = pace; this.give = give; this.at = this.to = this.speed = 0; }
    step(dt) { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { this.speed += (-this.pace * this.pace * (this.at - this.to) - 2 * this.give * this.pace * this.speed) * h; this.at += this.speed * h; } }
    rest(v) { this.at = this.to = v; this.speed = 0; }
    still(near) { return Math.abs(this.at - this.to) < near && Math.abs(this.speed) < near * 6; }
  }
  class PhoneLean {                                       // the phone's angles as a lean of -1 to 1, about however it is usually held
    turned(a) { this.angles = a; this.level = this.level || a; }
    after(dt) {
      if (!this.level) return [0, 0]; const off = [this.angles[0] - this.level[0], this.angles[1] - this.level[1]], full = 20 * PI / 180;
      if (Math.abs(off[0]) > PI || Math.abs(off[1]) > PI) { this.level = this.angles; return [0, 0]; }
      const k = 1 - Math.exp(-dt * .45); this.level = [this.level[0] + off[0] * k, this.level[1] + off[1] * k]; return [clamp(off[0] / full, -1, 1), clamp(-off[1] / full, -1, 1)];
    }
  }
  class Body {
    constructor() {
      this.open = new Spring(17, .78); this.spin = new Spring(10.5, .6); this.leanX = new Spring(16, .72); this.leanY = new Spring(16, .72); this.pullX = new Spring(15, .82); this.pullY = new Spring(15, .82); this.press = new Spring(26, 1); this.roll = new Spring(13, .5);      // roll: how it swings from the hand
      this.all = [this.open, this.spin, this.leanX, this.leanY, this.pullX, this.pullY, this.press, this.roll]; this.hand = null; this.w = WIDE; this.h = WIDE / ASPECT; this.k = 1; this.up = this.closing = this.held = false; this.passing = 2; this.phone = new PhoneLean(); this.drag = ''; this.from = 0;
    }
    get inHand() { return this.up && !this.closing; }
    get shown() { return clamp(this.open.at, 0, 1); }
    get arc() { return Math.sin(this.shown * PI); }
    get yaw() { return this.spin.at + this.leanX.at * .2 * this.shown; }
    get pitch() { return -this.leanY.at * .2 * this.shown + this.arc * .1; }
    get back() { return Math.cos(this.yaw) < 0; }
    get away() { return Math.hypot(this.pullX.at, this.pullY.at); }
    get scale() { return 1 - this.press.at * .025 - Math.min(.08, this.away / 2600); }
    get dim() { return .74 * this.shown * (1 - Math.min(.55, this.away / 420)); }
    get turned() { const y = this.yaw; return Math.atan2(Math.sin(y), Math.abs(Math.cos(y))) * (this.back ? -1 : 1); }
    get shine() { return this.turned * .95 + this.leanX.at * .3 + this.leanY.at * .22 + (this.passing > 0 && this.passing < 1 ? ease(this.passing) * 2 : 0); }
    get band() { if (this.passing > 0 && this.passing < 1) return [ease(this.passing), .3]; const by = Math.abs(this.turned); if (by < .08) return null; const at = .5 + Math.sign(this.turned) * (.5 - (by - .08) / .95); return at <= 0 || at >= 1 ? null : [at, Math.min(.34, by * 1.2)]; }
    get face() { return Math.round(this.spin.to / PI) * PI; }
    get perPixel() { return PI * .95 / this.w; }
    leave() { this.up = true; this.closing = false; this.open.to = 1; this.open.give = .78; this.spin.speed = 3.4; this.passing = -.35; }
    goHome() { if (!this.inHand) return; this.closing = true; this.held = false; this.drag = ''; this.hand = null; this.roll.to = 0; this.open.to = 0; this.open.give = 1; this.spin.to = Math.round(this.spin.at / (2 * PI)) * 2 * PI; for (const s of [this.leanX, this.leanY, this.pullX, this.pullY, this.press]) s.to = 0; }
    jump(to) { this.all.forEach(s => s.rest(0)); this.open.rest(to); this.up = to > 0; this.closing = false; this.passing = 2; }
    lean(x, y) { this.leanX.to = clamp(x, -1, 1); this.leanY.to = clamp(y, -1, 1); }
    // taken at x, y (from its middle, -1 to 1 each way)
    touched(x, y) { if (this.closing) return; this.held = true; this.press.to = 1; this.lean(x, y); this.at = [x, y]; this.up0 = this.face; this.pull0 = [this.pullX.at, this.pullY.at]; }
    hovered(x, y) { if (!this.inHand || this.held) return; const r = Math.max(Math.abs(x), Math.abs(y), 1), k = .9 * lerp(1, .4, clamp((r - 1) / 2.5, 0, 1)) / r; this.lean(x * k, y * k); }      // past its edge it goes on facing the pointer, less and less
    left() { if (!this.held) this.leanX.to = this.leanY.to = 0; }
    dragged(dx, dy, x, y) {
      if (!this.held || !this.inHand) return;
      if (!this.drag && Math.hypot(dx, dy) > 8) { this.drag = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'spin' : 'carry'; this.from = this.spin.at; this.leanX.to = this.leanY.to = 0; if (this.drag === 'carry') this.hand = {d: [dx, dy], last: [dx, dy], v: [0, 0]}; }
      if (!this.drag) this.lean(x, y);
      else if (this.drag === 'spin') { this.spin.rest(this.from + dx * this.perPixel); this.pullX.to = dx * .1; this.pullY.to = dy * .25; }
      else { this.hand.d = [dx, dy]; this.carry(); this.spin.to = this.up0; }
    }
    // where its middle is for the point it was taken by to stay under the hand, however it hangs
    carry() { const [x, y] = this.at, gx = x * this.w / 2, gy = y * this.h / 2, c = Math.cos(this.roll.at), s = Math.sin(this.roll.at); this.pullX.rest(this.pull0[0] + this.hand.d[0] + gx - (gx * c - gy * s)); this.pullY.rest(this.pull0[1] + this.hand.d[1] + gy - (gx * s + gy * c)); }
    letGo(vx, vy) {
      if (!this.held) return ''; const drag = this.drag; this.held = false; this.drag = ''; this.hand = null; this.press.to = 0; this.leanX.to = this.leanY.to = this.roll.to = 0;
      if (drag === 'spin') { const going = vx * this.perPixel, from = Math.round(this.from / PI), to = Math.round((this.spin.at + going * .2) / PI); this.spin.to = clamp(to, from - 3, from + 3) * PI; this.spin.speed = going; this.pullX.to = this.pullY.to = 0; return 'spun'; }
      if (drag === 'carry') {                             // far from its place, or thrown away from it, it goes home, by way of where it was thrown
        const px = this.pullX.at, py = this.pullY.at; this.pullX.speed = clamp(vx, -4000, 4000); this.pullY.speed = clamp(vy, -4000, 4000); this.spin.to = this.up0;
        if (this.away > 110 || (Math.hypot(vx, vy) > 750 && vx * px + vy * py > 0)) { this.goHome(); return 'home'; } this.pullX.to = this.pullY.to = 0;
      }
      return '';
    }
    turnOver(way = 1) { if (this.inHand) { this.spin.to = this.face + PI * way; this.spin.speed += 3 * way; } }
    step(dt) {
      if (this.phone.level) { const [x, y] = this.phone.after(dt); if (this.inHand && !this.held && !this.hovering) { this.leanX.to = x * -.55; this.leanY.to = y * -.55; } }
      const n = this.hand; if (n && dt > 0) {               // carried: it trails behind the hand, swings about the point it is held by, and hangs a little
        const k = 1 - Math.exp(-dt * 16), [x, y] = this.at; for (const i of [0, 1]) { n.v[i] += ((n.d[i] - n.last[i]) / dt - n.v[i]) * k; n.last[i] = n.d[i]; }
        this.roll.to = clamp((x * n.v[1] - y * n.v[0]) / 2800, -.34, .34) - x * .05; this.lean(x * .35 + n.v[0] / 1700, y * .35 + n.v[1] / 1700);
      }
      this.all.forEach(s => s.step(dt)); if (n) this.carry(); if (this.passing < 2) this.passing += dt / 1.1;
      return this.passing < 1 || this.held || !this.all.every(s => s.still(s === this.pullX || s === this.pullY ? .05 : .0004));
    }
    landed(way) { const w = Math.max(way, 1); return this.closing && Math.abs(this.open.at) * w < .3 && Math.abs(this.pullX.at) < .3 && Math.abs(this.pullY.at) < .3 && Math.abs(Math.atan2(Math.sin(this.spin.at), Math.cos(this.spin.at))) < .004 && Math.abs(this.open.speed) * w < 12; }
  }

  // ── how it looks ──
  const P = {name: new Path2D(NAME), by: new Path2D(BY), mono: new Path2D(MONO)};
  const SILVER = [[191, 199, 214], [241, 243, 248], [255, 220, 225], [255, 255, 255], [214, 226, 255], [241, 243, 248], [180, 189, 206]], AT = [0, .3, .43, .5, .57, .7, 1], INK = [242, 243, 246];
  const rgb = (c, a = 1) => `rgba(${c[0].toFixed(1)},${c[1].toFixed(1)},${c[2].toFixed(1)},${a.toFixed(4)})`;
  // silver over a box, its highlight moved along it by `shine`; it runs there and back, so it is the same again at 2
  function foil(g, x, y, w, h, shine, metal) {
    const s = ((shine % 2) + 2) % 2, ax = w, ay = h * .6, N = 5, x0 = x + ax * (s - 3), y0 = y + ay * (s - 3), q = g.createLinearGradient(x0, y0, x0 + ax * N, y0 + ay * N);      // from three lengths before the box to two after it
    for (let k = 0; k < N; k++) for (let i = 0; i < 7; i++) { const j = (k - 3) % 2 ? 6 - i : i, t = (k - 3) % 2 ? 1 - AT[j] : AT[j]; q.addColorStop((k + t) / N, rgb(SILVER[j].map((v, c) => lerp(INK[c], v, metal)))); }
    return q;
  }
  // stamped in: a dark hair along the edges nearest the light, above and to the left, and a fainter lit one opposite
  function stamped(g, draw, fill, deep, thick, u = 1) {
    if (deep > 0) for (const [x, y, c] of [[-.55, -.7, `rgba(0,0,0,${.55 * deep})`], [.4, .5, `rgba(255,255,255,${.2 * deep})`]]) { g.save(); g.translate(x * thick * u, y * thick * u); g.fillStyle = c; draw(); g.restore(); }
    g.fillStyle = fill; draw();
  }
  function monogram(g, x, y, tall, shine, metal, deep, thick) { const s = tall / 1000; g.save(); g.translate(x, y); g.scale(s, s); stamped(g, () => g.fill(P.mono, 'evenodd'), foil(g, 0, 0, 791, 1000, shine, metal), deep, thick, 1 / s); g.restore(); }
  const easeOut = x => { let t = x; for (let i = 0; i < 6; i++) { const u = 1 - t, f = 3 * u * t * t * .58 + t * t * t - x, d = 6 * u * t * .58 + 3 * t * t * (1 - .58) || 1; t = clamp(t - f / d, 0, 1); } return 3 * (1 - t) * t * t + t * t * t; };   // cubic (0, 0, .58, 1)
  const wash = (g, w, h, x, y, stops) => { const q = g.createLinearGradient(0, 0, x, y); for (const [at, a] of stops) q.addColorStop(at, `rgba(21,24,30,${a.toFixed(4)})`); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  const corner = open => lerp(16, 22, clamp(open, 0, 1));
  function front(g, w, h, open, shine, lit) {               // lit: the row under a mouse, 0 to 1: its print turns to foil already
    const mix = (a, b) => lerp(a, b, open), part = (a, b) => clamp((open - a) / (b - a), 0, 1), own = easeOut(part(0, .5)), turned = Math.max(own, lit * .9), row = 1 - ease(own);
    if (row > 0) wash(g, w, h, w, 0, [[0, .55 * row], [.32, .3 * row], [.62, 0]]);         // behind the words, more of the tone they are over
    if (open > 0) wash(g, w, h, 0, h, [[.4, 0], [1, .62 * clamp(open, 0, 1)]]);
    const pad = mix(20, 24); monogram(g, pad, mix((h - 36) / 2, pad), mix(36, 46), shine, turned, turned, 1);
    const left = lerp(63, 24, ease(part(.35, 1))), foot = h - mix((h - 43) / 2, 18), s = mix(17 / 27, 1);      // the words wait to slide over until the monogram is clear above them
    g.save(); g.translate(left, foot); g.scale(s, s); g.translate(0, UP - LINE); stamped(g, () => g.fill(P.name), foil(g, 0, -UP, NAME_W, LINE, shine, turned), turned, 1); g.restore();
    g.save(); g.translate(left, foot - LINE * s - BY_H - mix(1, 0) + BY_UP); g.fillStyle = rgb(INK, .75); g.fill(P.by); g.restore();
  }
  // the light on the whole face: where a finger tips it, the band that crosses it, the shade of the side turned away, its lit edge
  function light(g, w, h, b, open, lit, spot) {
    if (lit > .005) { const q = g.createRadialGradient(spot[0], spot[1], 0, spot[0], spot[1], 230); q.addColorStop(0, `rgba(255,255,255,${.17 * lit})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    const shown = Math.max(clamp(open, 0, 1), lit * .4); if (shown <= 0) return; const lx = b.leanX.at, ly = b.leanY.at, tipped = Math.min(1, Math.hypot(lx, ly)) * shown, box = () => g.fillRect(0, 0, w, h);
    if (tipped > .01) { const x = w * (.5 + lx / 2), y = h * (.5 + ly / 2), q = g.createRadialGradient(x, y, 0, x, y, w * .62); q.addColorStop(0, `rgba(255,255,255,${.2 * tipped})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; box(); }
    const band = b.band; if (band) { const [at, bright] = band, ax = w, ay = h * .45, x = ax * (at * 1.5 - .5), y = ay * (at * 1.5 - .5), q = g.createLinearGradient(x, y, x + ax * .42, y + ay * .42); for (const [t, c, a] of [[0, '255,255,255', 0], [.38, '255,233,236', .5], [.5, '255,255,255', 1], [.62, '228,236,255', .5], [1, '255,255,255', 0]]) q.addColorStop(t, `rgba(${c},${a * bright * shown})`); g.fillStyle = q; box(); }
    const away = (1 - Math.abs(Math.cos(b.yaw))) * .55 * shown; if (away > .002) { g.fillStyle = `rgba(0,0,0,${away})`; box(); }
    const a = PI * .17 + (b.shine % 2) * 1.05, rx = Math.cos(a) * w / 2, ry = Math.sin(a) * w / 2, e = clamp(shown * 2, 0, 1), q = g.createLinearGradient(w / 2 - rx, h / 2 - ry, w / 2 + rx, h / 2 + ry); q.addColorStop(0, `rgba(255,255,255,${.72 * e})`); q.addColorStop(.45, `rgba(255,255,255,${.1 * e})`); q.addColorStop(1, `rgba(255,255,255,${.24 * e})`);
    g.strokeStyle = q; g.lineWidth = 1; g.beginPath(); if (g.roundRect) g.roundRect(.5, .5, w - 1, h - 1, corner(open) - .5); else g.rect(.5, .5, w - 1, h - 1); g.stroke();
  }

  // ── how it is held ──
  const arrow = '<svg class="bc-go" viewBox="0 0 13 13" aria-hidden="true"><path d="M3 10 10 3M4.5 3H10V8.5"/></svg>';
  function card(row) {
    row.innerHTML = `<div class="bc-card"><i class="bc-sh"></i><i class="bc-e"></i><i class="bc-e"></i><i class="bc-e"></i><div class="bc-f"><div class="bc-in"><canvas class="bc-sky"></canvas><canvas class="bc-ink"></canvas>
      <div class="bc-links" hidden><a href="https://github.com/BrAtUkA" target="_blank" rel="noopener" aria-label="GitHub"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path class="d" d="${GITHUB}" transform="translate(-.55 -.7)"/><path d="${GITHUB}"/></svg>${arrow}</a>
      <a href="${row.dataset.site || '/'}" aria-label="bratuka.dev"><svg viewBox="0 -14 ${SITE_W} 18.4" width="${SITE_W}" height="18.4" aria-hidden="true"><path class="d" d="${SITE}" transform="translate(-.5 -.6)"/><path d="${SITE}"/></svg>${arrow}</a></div></div></div></div>`;
    const $ = s => row.querySelector(s), el = $('.bc-card'), face = $('.bc-f'), inn = $('.bc-in'), skyC = $('.bc-sky'), inkC = $('.bc-ink'), links = $('.bc-links'), sh = $('.bc-sh'), edges = [...row.querySelectorAll('.bc-e')], g = inkC.getContext('2d');
    row.tabIndex = 0; row.setAttribute('role', 'button'); row.setAttribute('aria-label', 'Made by BrAtUkA. Opens the card');
    const lay = document.createElement('div'); lay.className = 'bc-lay'; lay.setAttribute('role', 'dialog'); lay.setAttribute('aria-modal', 'true'); lay.setAttribute('aria-label', 'BrAtUkA’s card'); lay.innerHTML = '<div class="bc-dim"></div>'; const dim = lay.firstChild;
    const b = new Body(), touch = new Sky.Touch(), lit = new Spring(13, .9), tipX = new Spring(14, .7), tipY = new Spring(14, .7); let spot = [0, 48], idle = 0, sky, drawn = false, out = false, raf = 0, last = 0, clock = 0, skyAt = -1, seen = false, down = false, over = null, max = [0, 0], dpr = 1, finger = null, trail = [], start = [0, 0], y0 = 0, was = '';
    const api = {b, pick: () => pick(), putAway: () => putAway(), get out() { return out; }, hold: false};      // hold: the sky stands still (for the checks)
    // the row's own box, and where the card is held: a bank card's shape, 400 px wide on a phone, more where there is room
    const rowBox = () => row.getBoundingClientRect(), hand = () => { const k = clamp(Math.min(innerHeight / 780, innerWidth / 900), 1, 1.4), w = Math.min(innerWidth - 40, WIDE * k); return {x: innerWidth / 2, y: innerHeight * .47, w, h: w / ASPECT, k: Math.max(1, w / WIDE)}; };
    let box = {width: 0, height: ROW, left: 0, top: 0}, to = hand();
    function fit() {
      box = rowBox(); to = hand(); b.w = to.w; b.h = to.h; dpr = Math.min(devicePixelRatio || 1, 3); max = [Math.ceil(Math.max(box.width, to.w)) + 2, Math.ceil(Math.max(ROW, to.h)) + 2]; const s = Math.min(dpr, 2);
      for (const [c, d] of [[skyC, s], [inkC, dpr]]) { const W = Math.ceil(max[0] * d), H = Math.ceil(max[1] * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = W / d + 'px'; c.style.height = H / d + 'px'; } } skyAt = -1;
    }
    function draw(now) {
      const open = b.open.at, shown = b.shown, w = lerp(box.width, to.w, shown), h = lerp(ROW, to.h, shown), back = b.back, k = lerp(1, to.k, shown), r = corner(open) * k;
      // the sky moves at its own pace, and with every frame while the card changes shape
      const size = `${w.toFixed(1)} ${h.toFixed(1)} ${back} ${shown.toFixed(4)}`; if (sky && (size !== was || now - skyAt > 26 || touch.here > .01)) { if (sky.draw(back ? Sky.LOOKS.back : Sky.mix(Sky.LOOKS.row, Sky.LOOKS.card, shown), clock, w, h, Math.min(dpr, 2), touch)) { skyAt = now; was = size; if (!drawn) { drawn = true; skyC.classList.add('on'); } } }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, inkC.width, inkC.height); g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
      const W = w / k, H = h / k; if (back) { const tall = H * .52, wide = tall * .791; monogram(g, (W - wide) / 2, (H - tall) / 2, tall, -b.shine, 1, 1, 1.5); } else front(g, W, H, open, b.shine + lit.at * (spot[0] / Math.max(1, box.width) - .5) * 1.6, lit.at); light(g, W, H, b, open, lit.at, [spot[0] / k, spot[1] / k]);
      el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.setProperty('--r', r + 'px'); inn.style.transform = back ? 'scaleX(-1)' : '';
      const ways = !back && open > .55; if (links.hidden === ways) links.hidden = !ways; if (ways) { links.style.opacity = clamp((open - .6) / .35, 0, 1) * Math.pow(Math.abs(Math.cos(b.yaw)), .6); links.style.transform = `scale(${k})`; }
      const tip = lit.at > .001 || Math.abs(tipX.at) + Math.abs(tipY.at) > .0005 ? ` rotateX(${-tipY.at * .1}rad) rotateY(${tipX.at * .045}rad) scale(${1 + lit.at * .012})` : '';      // the row's own tilt under a mouse, carried into the card as it leaves
      if (!out) { el.style.transform = down ? 'scale(.985)' : ''; face.style.transform = tip && `perspective(900px)${tip}`; return; }
      const cx = lerp(box.left + box.width / 2, to.x, open) + b.pullX.at, cy = lerp(box.top + ROW / 2, to.y, open) + b.pullY.at - b.arc * 12, turn = z => `perspective(${900 * k}px) rotateZ(${b.roll.at}rad) rotateX(${b.pitch}rad) rotateY(${b.yaw}rad) scale(${b.scale})${tip} translateZ(${z}px)`;
      const px = b.moving === false ? v => Math.round(v * dpr) / dpr : v => v;                     // at rest, on whole pixels: the lettering is sharpest there
      el.style.transform = `translate3d(${px(cx - w / 2)}px,${px(cy - h / 2)}px,0)`; face.style.transform = turn(0); edges.forEach((e, i) => { e.style.transform = turn((back ? 1 : -1) * (3 - i) * k); e.style.opacity = shown; });
      sh.style.transform = `translate(${b.leanX.at * 12}px,${22 + b.leanY.at * 8}px) ${turn(0)}`; sh.style.opacity = shown; dim.style.opacity = b.dim;
    }
    function frame(ms) {
      raf = 0; const dt = Math.min(.05, last ? (ms - last) / 1000 : 0); last = ms; if (!api.hold) clock += dt; touch.step(dt, over);
      const on = !out && over && !still.matches; lit.to = on ? 1 : 0; tipX.to = on ? clamp(over[0] / Math.max(1, box.width) * 2 - 1, -1, 1) : 0; tipY.to = on ? clamp(over[1] / ROW * 2 - 1, -1, 1) : 0; if (on) { spot[0] += (over[0] - spot[0]) * (1 - Math.exp(-dt * 14)); spot[1] += (over[1] - spot[1]) * (1 - Math.exp(-dt * 14)); } for (const s of [lit, tipX, tipY]) { s.step(dt); if (s.still(.0005)) s.rest(s.to); }
      // left alone in the hand it is never quite still: a breath of a sway, enough for the foil to live
      if (out && b.inHand && !b.held && !b.hovering && !b.phone.level && !still.matches) { idle += dt; if (idle > 1.6) { const a = Math.min(1, (idle - 1.6) / 2), t = idle - 1.6; b.lean(Math.sin(t * .8) * .16 * a, Math.sin(t * .57) * .13 * a); } } else idle = 0;
      if (out) { box = rowBox(); const moving = b.step(dt); b.moving = moving; if (b.landed(Math.max(Math.hypot(to.x - box.left - box.width / 2, to.y - box.top - ROW / 2), Math.abs(to.w - box.width), to.h - ROW))) land(); }      // (its row may be right behind it: then it is its shape that has the longest way)
      draw(ms); if ((out || seen) && !document.hidden && !(still.matches && !out)) go();
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    function pick() {
      if (out) return; fit(); out = true; down = false; over = null; buzz(8); y0 = scrollY; document.body.appendChild(lay); lay.appendChild(el); row.classList.add('out'); el.tabIndex = -1; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'BrAtUkA’s card. Enter turns it over, Escape puts it back');
      if (still.matches) b.jump(1); else b.leave(); addEventListener('deviceorientation', tilt); el.focus({preventScroll: true}); document.dispatchEvent(new Event('card:out')); last = 0; if (raf) cancelAnimationFrame(raf); raf = 0; frame(performance.now());
    }
    function land() { out = false; b.jump(0); el.removeAttribute('role'); el.removeAttribute('aria-label'); el.removeAttribute('tabindex'); row.appendChild(el); lay.remove(); row.classList.remove('out'); edges.forEach(e => { e.style.opacity = 0; }); sh.style.opacity = 0; removeEventListener('deviceorientation', tilt); if (lay.dataset.keys || lay.dataset.home) row.focus({preventScroll: true}); delete lay.dataset.keys; delete lay.dataset.home; document.dispatchEvent(new Event('card:home')); }
    const putAway = () => { if (!out) return; if (still.matches) { b.jump(0); land(); go(); } else b.goHome(); };
    // which way is up in the phone's own directions, as its roll and pitch
    function tilt(e) { if (e.beta == null || (screen.orientation && screen.orientation.angle)) return; const B = e.beta * PI / 180, G = e.gamma * PI / 180, x = -Math.cos(B) * Math.sin(G), y = Math.sin(B), z = Math.cos(B) * Math.cos(G); b.phone.turned([-Math.asin(clamp(x, -1, 1)), Math.atan2(z, y)]); }

    row.addEventListener('click', e => { if (!out) { e.preventDefault(); pick(); } });
    row.addEventListener('keydown', e => { if (!out && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lay.dataset.keys = 1; pick(); } });
    row.addEventListener('pointerdown', () => { if (!out) { down = true; go(); } }); addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; });
    const inRow = e => { if (!out && e.pointerType === 'mouse') { const r = rowBox(); over = [e.clientX - r.left, e.clientY - r.top]; } }; row.addEventListener('pointermove', inRow); row.addEventListener('pointerleave', () => { if (!out) over = null; });
    const place = e => [(e.clientX - to.x - b.pullX.at) / to.w * 2, (e.clientY - to.y - b.pullY.at) / to.h * 2];
    // it faces the pointer wherever that is on the screen
    lay.addEventListener('pointermove', e => { if (out && finger === null && e.pointerType === 'mouse' && !still.matches) { b.hovering = true; const [x, y] = place(e); b.hovered(x, y); if (Math.abs(x) < 1 && Math.abs(y) < 1) under(e); else over = null; } }); lay.addEventListener('pointerleave', () => { b.hovering = false; b.left(); over = null; });
    const under = e => { const [x, y] = place(e); over = [(b.back ? 1 - x : 1 + x) * to.w / 2, (1 + y) * to.h / 2]; };        // the sky feels the hand too
    dim.addEventListener('click', putAway);
    el.addEventListener('pointerdown', e => { if (!out || finger !== null || e.button || !b.inHand) return; finger = e.pointerId; start = [e.clientX, e.clientY]; trail = [[e.timeStamp, ...start]]; el.dataset.moved = ''; if (!still.matches) { b.touched(...place(e)); under(e); } });
    el.addEventListener('pointermove', e => {
      if (!out || e.pointerId !== finger || still.matches) return; const dx = e.clientX - start[0], dy = e.clientY - start[1]; trail.push([e.timeStamp, e.clientX, e.clientY]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift();
      b.dragged(dx, dy, ...place(e)); under(e); if (b.drag && !el.dataset.moved) { el.dataset.moved = 1; try { el.setPointerCapture(finger); } catch (er) {} }
    });
    const up = (e, cancelled) => {
      if (e.pointerId !== finger) return; finger = null; const [t0, x, y] = trail[0], dt = Math.max(1, e.timeStamp - t0) / 1000, fresh = e.timeStamp - trail[trail.length - 1][0] < 60, v = cancelled || !fresh ? [0, 0] : [(e.clientX - x) / dt, (e.clientY - y) / dt];
      const tap = !cancelled && !el.dataset.moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8 && !e.target.closest('.bc-links a'); if (e.pointerType !== 'mouse') over = null;
      if (still.matches) { if (tap) b.spin.rest(b.face + PI); return; } if (b.letGo(...v)) buzz(5); if (tap) { buzz(8); b.turnOver(place(e)[0] < 0 ? -1 : 1); }      // the side that was tapped goes back
    };
    el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true));
    links.addEventListener('click', e => { if (el.dataset.moved) e.preventDefault(); e.stopPropagation(); }); links.addEventListener('dragstart', e => e.preventDefault());
    lay.addEventListener('keydown', e => {
      if (e.key !== 'Escape') lay.dataset.keys = 1;                    // from here on the keyboard is what holds it: show where it is
      if (e.key === 'Escape') { e.preventDefault(); lay.dataset.home = 1; putAway(); } else if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (still.matches) b.spin.rest(b.face + PI); else b.turnOver(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); if (!still.matches) b.turnOver(e.key === 'ArrowRight' ? 1 : -1); }
      else if (e.key === 'Tab') { const f = [el, ...(links.hidden ? [] : links.querySelectorAll('a'))], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    });
    // the page can be scrolled while it is out: it goes home, to wherever its row is by then
    addEventListener('scroll', () => { if (out && b.inHand && Math.abs(scrollY - y0) > 40) putAway(); }, {passive: true});
    addEventListener('resize', () => { fit(); go(); }); document.addEventListener('visibilitychange', () => { last = 0; go(); }); still.addEventListener('change', go);
    // the sky starts when the row comes near
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) { if (!sky) { sky = Sky.painter(skyC); row.classList.toggle('plain', !sky); } last = 0; go(); } }, {rootMargin: '200px'}).observe(row);
    row.__card = api; fit(); draw(0); new ResizeObserver(() => { if (!out) { fit(); draw(performance.now()); go(); } }).observe(row);
  }
  window.Card = {Body, Spring, mount: card};
  document.querySelectorAll('.bc').forEach(card);
})();
