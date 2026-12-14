import type { Track } from './types';

const TRACK: Track = {
  id: 'apt',
  name: 'Aptitude and quant',
  short: 'Aptitude',
  blurb: "Numerical, probability and reasoning questions from online assessments and quant screens (HackerRank, SHL, Citadel and Goldman Sachs style). Each lesson gives the method, the shortcuts and worked examples. Use the Speed round page to drill the arithmetic.",
  lessons: [
    {
      id: "apt-mental",
      title: "Fast mental math",
      minutes: 12,
      body: `Online assessments give you about a minute a question. The math is rarely hard, but slow arithmetic eats the clock. A handful of tricks covers most of what shows up, and the Speed round page is where you drill them until they are automatic.

The big idea: never multiply the hard way when a number sits near a round base like 10, 50, 100 or 1000. Work with the distance from the base instead.

Multiplying two numbers near 100

Write each number as its distance from 100. Cross subtract to get the first part, multiply the distances to get the last two digits.

\`\`\`text
97 × 96
distances: 97 is -3, 96 is -4
first part: 97 - 4 = 93   (or 96 - 3, same thing)
last two digits: (-3) × (-4) = 12
answer: 9312
\`\`\`

Above 100 works the same way with positive distances. 104 × 108: first part 104 + 8 = 112, last part 4 × 8 = 32, so 11232. If the last part has three digits, carry the extra digit. If one number is above and one below, the last part is negative, so subtract it: 103 × 96 gives 99 then 3 × (-4) = -12, so 9900 minus 12 = 9888.

When the two numbers sit evenly around a round number, use the difference of squares: 103 × 97 = 100² minus 3² = 9991.

Squares

- Ending in 5: take the leading part n, compute n × (n + 1), then append 25. So 65² is 6 × 7 = 42, then 25, giving 4225.
- Near 50: (50 + a)² = (25 + a) hundreds plus a². So 53² = 28 hundreds plus 09 = 2809, and 47² = 22 hundreds plus 09 = 2209.
- Near 100 or 1000: same base trick as multiplication. 996² is 992 then 016, so 992016 (three digits at the end because the base is 1000).
- Anything else: (a + b)² = a² + 2ab + b². 104² = 10000 + 800 + 16 = 10816.

Small multipliers

- × 5: halve, then times 10. 846 × 5 = 4230.
- × 25: times 100, then divide by 4. 36 × 25 = 900.
- × 11 for two digit numbers: put the digit sum in the middle. 72 × 11 = 7, 9, 2 = 792. If the sum is 10 or more, carry: 78 × 11 = 858.
- × 9 or × 99: times 10 or 100, then subtract once. 47 × 99 = 4700 minus 47 = 4653.

Fraction and percent table (learn this cold)

\`\`\`text
1/2  = 50%       1/8  = 12.5%      1/12 = 8.33%
1/3  = 33.33%    3/8  = 37.5%      1/15 = 6.67%
1/4  = 25%       5/8  = 62.5%      1/16 = 6.25%
1/5  = 20%       7/8  = 87.5%      1/20 = 5%
1/6  = 16.67%    1/9  = 11.11%     1/25 = 4%
1/7  = 14.29%    1/11 = 9.09%      1/40 = 2.5%
\`\`\`

Multiples follow directly: 3/7 is 3 × 14.29 = 42.86%, 5/6 is 83.33%. When you see 37.5% in a question, think 3/8 and the numbers usually come out whole.

Also useful: x% of y equals y% of x. 16% of 25 is the same as 25% of 16, which is 4.

Estimation

Most quant screens have answer choices that are spread out. Round to friendly numbers, and track which way you rounded so you know if the true answer is a bit above or below.

\`\`\`text
4872 × 0.198
0.198 is just under 0.2, so think 4872 / 5 = 974.4
you rounded the multiplier up, so the true answer is a little lower
true value: 964.7
\`\`\`

Worked example 1. Compute 98 × 97. Distances are -2 and -3. First part 98 minus 3 = 95. Last part 2 × 3 = 06. Answer 9506.

Worked example 2. What is 19.8% of 4960? Take 20%, which is 992. Then subtract 0.2% of 4960, which is about 9.9. Answer about 982 (exactly 982.08).

Worked example 3. A chart shows a segment worth 7/8 of 2400. Do not divide by 8 and multiply. Use 87.5%, or better, 2400 minus one eighth of 2400 = 2400 minus 300 = 2100.`,
    },
    {
      id: "apt-percent",
      title: "Percentages",
      minutes: 10,
      body: `Almost every percent question is one of three shapes: find the change, stack several changes, or undo a change. If you can name which shape you are in, the setup takes five seconds.

Percent change

Change divided by the starting value. Always the starting value.

\`\`\`text
percent change = (new - old) / old × 100
80 to 100: +20 on a base of 80 = +25%
100 to 80: -20 on a base of 100 = -20%
\`\`\`

That asymmetry is the trap behind a lot of wrong answers. Going up 25% and then down 20% gets you back where you started.

Successive changes

Multiply the factors. Never add the percents.

\`\`\`text
+20% then -20%:  1.2 × 0.8 = 0.96, so a 4% drop overall
+10% three times: 1.1³ = 1.331, so +33.1%
shortcut for two changes a and b: a + b + ab/100
+20 and -20: 20 - 20 + (20 × -20)/100 = -4
\`\`\`

The two step shortcut is handy when the numbers are messy. For three or more steps, multiply factors.

Reverse percent (finding the original)

If a price after a 20% increase is 600, the original is 600 / 1.2 = 500. The classic wrong move is to take 20% off 600 and get 480. The 20% was of the original, not of 600.

Same with tax and discounts. A bill of 2300 that includes 15% tax had a pre tax amount of 2300 / 1.15 = 2000.

"More than" and "less than"

If A is 25% more than B, then B is less than A by 25/125 = 20%. The general rule: if A is r% more than B, B is r/(100 + r) of A less. The same formula answers the consumption question: if price rises 25%, you must cut consumption by 20% to keep spending the same.

\`\`\`text
price up r%  ->  cut consumption by r / (100 + r)
r = 25: 25/125 = 20%
r = 50: 50/150 = 33.33%
\`\`\`

Growth over years

Population or revenue growing at r% a year for n years is the same as compound interest: P × (1 + r/100)ⁿ. 10000 growing 10% a year for 2 years is 10000 × 1.21 = 12100, not 12000.

Worked example 1. A stock drops 20% on Monday and rises 20% on Tuesday. Net change? Factors 0.8 × 1.2 = 0.96, so it is down 4%.

Worked example 2. After a 20% discount a jacket costs 480. What was the list price, and what percent rise brings 480 back to it? List price 480 / 0.8 = 600. The rise needed is 120 on a base of 480, which is 25%.

Worked example 3. A's salary is 40% more than B's. By what percent is B's salary less than A's? 40 / 140 = 28.57%.`,
    },
    {
      id: "apt-profit",
      title: "Profit, loss and discount",
      minutes: 10,
      body: `Keep three prices straight: cost price (CP), marked price (MP, the tag) and selling price (SP, what the customer pays). Profit and loss percent are on cost. Discount percent is on marked price. Mixing up the base is the single most common mistake.

\`\`\`text
profit % = (SP - CP) / CP × 100
SP = CP × (1 + profit%)       SP = CP × (1 - loss%)
discount % = (MP - SP) / MP × 100
SP = MP × (1 - discount%)
\`\`\`

Markup then discount

Chain the factors. A shop marks goods 40% above cost and then gives 25% off: 1.4 × 0.75 = 1.05, so the profit is 5%. People add and subtract (40 minus 25 = 15%) and get it wrong.

Successive discounts work the same way: 20% then 10% off is 0.8 × 0.9 = 0.72, so a 28% total discount, not 30%.

Same selling price, equal profit and loss

If two items sell for the same price, one at x% profit and one at x% loss, the result is always a loss of x²/100 percent. At 20% that is a 4% loss. The reason: the loss item had the higher cost, so the loss is on a bigger base.

\`\`\`text
both sell at 1200
item 1: CP = 1200 / 1.2 = 1000 (profit 200)
item 2: CP = 1200 / 0.8 = 1500 (loss 300)
total CP 2500, total SP 2400, loss 100 = 4%
\`\`\`

Dishonest dealer

A trader who claims to sell at cost but uses a 900 g weight for every kilogram gains 100 on every 900 of real goods, so 100/900 = 11.11%. The base is what he actually gives, not what he claims. If he also marks up 10%, his total factor is 1.1 × 1000/900 = 1.2222, a 22.22% gain.

Worked example 1. Selling an item for 720 causes a 10% loss. What price gives a 15% gain? CP = 720 / 0.9 = 800. SP = 800 × 1.15 = 920.

Worked example 2. What discount on the marked price lets a shop that marks up 40% just break even? You need MP × (1 minus d) = CP, so 1 minus d = 1/1.4 = 0.714. The discount is about 28.57% (exactly 2/7).

Worked example 3. A retailer buys at 80, marks the price at 120 and sells after a 10% discount. Profit percent? SP = 108. Profit 28 on a cost of 80 is 35%.`,
    },
    {
      id: "apt-ratio",
      title: "Ratio, proportion, partnership and mixtures",
      minutes: 14,
      body: `A ratio is just parts. Once you know the total number of parts, every share is a multiplication.

Combining ratios

To merge a:b and b:c, make the shared term match. If a:b = 2:3 and b:c = 4:5, scale the first by 4 and the second by 3 so b is 12 in both. Then a:b:c = 8:12:15. Writing 2:3:5 is the classic error, since the two 3 and 4 values for b describe different scales.

Proportion

Direct proportion: twice the input, twice the output (cost and quantity). Inverse proportion: twice the workers, half the time. Ask which one before you set up the equation.

Partnership

Profit is split in the ratio of capital × time.

\`\`\`text
A puts in 6000 for 12 months -> 72000
B puts in 8000 for  6 months -> 48000
ratio 72000 : 48000 = 3 : 2
profit 25000 -> A gets 15000, B gets 10000
\`\`\`

Mixtures and alligation

Alligation is the fast way to find the ratio to mix two things at different prices (or strengths) to hit a target. Put the target in the middle, then take the differences crosswise.

\`\`\`text
cheap 40         dear 55
          45
   55 - 45 = 10     45 - 40 = 5
cheap : dear = 10 : 5 = 2 : 1
\`\`\`

The cheap one gets the distance from the dear one. That swap is what people forget. A sanity check helps: the target 45 is closer to 40, so you need more of the cheap one.

When you mix two solutions directly, use a weighted average. 30 L of 20% acid plus 20 L of 50% acid has 6 + 10 = 16 L of acid in 50 L, which is 32%. The simple average (35%) is wrong because the volumes differ.

Repeated replacement

A container holds V litres of milk. Each time you take out x litres and replace with water. After n rounds the milk left is V × (1 minus x/V)ⁿ.

\`\`\`text
40 L milk, remove 4 L and top up with water, 3 times
milk left = 40 × (36/40)³ = 40 × 0.729 = 29.16 L
\`\`\`

Subtracting 4 L three times (giving 28 L) is wrong because later rounds remove a mix, not pure milk.

Worked example 1. How many kg of rice at 55 per kg must be mixed with 20 kg of rice at 40 per kg to get a mix worth 45 per kg? Alligation gives cheap:dear = 2:1. With 20 kg cheap, you need 10 kg dear.

Worked example 2. a:b = 2:3 and b:c = 4:5, and a + b + c = 175. Find c. The merged ratio is 8:12:15, which is 35 parts. One part is 5, so c = 75.

Worked example 3. A and B start a business with 6000 each. B leaves after 8 months. Year end profit 10000. Shares are 6000 × 12 : 6000 × 8 = 3:2, so A gets 6000 and B gets 4000.`,
    },
    {
      id: "apt-avg",
      title: "Averages and weighted averages",
      minutes: 9,
      body: `Average = total / count. Most average questions are really total questions, so convert to totals first and the rest is subtraction.

Adding or removing an item

The average of 5 numbers is 20, so the total is 100. Remove one and the average of the other 4 is 18, so their total is 72. The removed number is 100 minus 72 = 28. Thinking "the average dropped by 2, so the number is 2" is the trap.

Weighted averages

When groups have different sizes, weight by size.

\`\`\`text
class A: 30 students, average 70 -> total 2100
class B: 20 students, average 80 -> total 1600
combined: 3700 / 50 = 74   (not 75)
\`\`\`

The combined average always sits between the group averages, closer to the bigger group. That one line lets you kill wrong options instantly.

Deviation trick

Pick a convenient base, average the deviations, then add the base back. For 47, 52, 49, 55, 51 with base 50: deviations -3, 2, -1, 5, 1 sum to 4, average 0.8, so the mean is 50.8.

Handy facts

- Average of an evenly spaced list is the middle term, or the average of the first and last.
- Average of 1 to n is (n + 1)/2. So the average of the first 50 natural numbers is 25.5.
- If every value goes up by k, the average goes up by k. If every value is multiplied by k, so is the average.

Worked example 1. A batter's average after 10 innings is 40. They score 95 in the 11th. New average? Total goes from 400 to 495, and 495/11 = 45.

Worked example 2. Same batter, what score in the 11th innings raises the average to 42? Need a total of 42 × 11 = 462, so the score must be 462 minus 400 = 62.

Worked example 3. A group of 50 has a combined average of 76. The 20 in group B average 80. What do the 30 in group A average? Total 3800 minus 1600 = 2200, and 2200/30 = 73.33.`,
    },
    {
      id: "apt-tsd",
      title: "Time, speed and distance",
      minutes: 14,
      body: `Everything comes from distance = speed × time. The work is in choosing the right speed (relative or combined) and keeping units consistent.

Units

km/h to m/s: multiply by 5/18. m/s to km/h: multiply by 18/5. So 72 km/h is 20 m/s, 90 km/h is 25 m/s, 54 km/h is 15 m/s. Memorise those three and you rarely need to convert by hand.

Average speed is not the average of speeds

Average speed = total distance / total time. For a round trip at speeds a and b over the same distance, it is the harmonic mean 2ab/(a + b).

\`\`\`text
go at 60, return at 40
2 × 60 × 40 / 100 = 48 km/h   (not 50)
\`\`\`

You spend more time at the slower speed, so the answer is pulled below 50. If instead you drive equal times at each speed, then the plain average is right. Read which one is equal.

Relative speed

- Moving toward each other (opposite directions): add speeds.
- Moving the same direction (chasing): subtract speeds.

Trains

A train crossing a pole or a person covers its own length. Crossing a platform or bridge covers its length plus the platform. Two trains passing each other cover the sum of both lengths at the relative speed.

\`\`\`text
180 m train at 72 km/h (20 m/s) crosses a 220 m platform
distance 180 + 220 = 400, time 400 / 20 = 20 s

trains of 120 m and 80 m at 50 and 40 km/h
opposite: 90 km/h = 25 m/s, time = 200 / 25 = 8 s
same way: 10 km/h = 25/9 m/s, time = 200 / (25/9) = 72 s
\`\`\`

Boats and streams

With boat speed b in still water and stream speed s: downstream is b + s, upstream is b minus s. So b = (down + up)/2 and s = (down minus up)/2.

Meeting and catching up

Two people 300 km apart driving toward each other at 60 and 40 meet after 300/100 = 3 hours. For a chase, divide the head start distance by the speed difference.

Worked example 1. A boat goes 15 km/h downstream and 9 km/h upstream. Boat speed is (15 + 9)/2 = 12, stream speed is (15 minus 9)/2 = 3.

Worked example 2. A leaves at 40 km/h. Two hours later B follows at 60 km/h. A's head start is 80 km, the gap closes at 20 km/h, so B catches up 4 hours after starting.

Worked example 3. A car covers three equal legs at 20, 30 and 60 km/h. Average speed is 3 / (1/20 + 1/30 + 1/60) = 3 / (6/60) = 30 km/h.`,
    },
    {
      id: "apt-work",
      title: "Time and work, pipes and cisterns",
      minutes: 11,
      body: `Turn every "does the job in N days" into a rate of 1/N jobs per day. Rates add. Times do not.

\`\`\`text
A alone: 10 days -> 1/10 per day
B alone: 15 days -> 1/15 per day
together: 1/10 + 1/15 = 5/30 = 1/6 per day -> 6 days
\`\`\`

Averaging the times (12.5) or adding them (25) is wrong. Sanity check: together must be faster than the faster person alone, so under 10.

The LCM trick

Pick a job size equal to the LCM of the days so the rates are whole numbers. Job = 30 units. A does 3 a day, B does 2, together 5, so 6 days. This is faster under time pressure than fractions.

Finding one person's rate

Together 12 days, A alone 20 days. B's rate is 1/12 minus 1/20 = 2/60 = 1/30, so B takes 30 days.

Pipes and cisterns

Same thing, but outlet pipes have negative rates.

\`\`\`text
inlet A fills in 6 h, inlet B fills in 8 h, outlet C empties in 12 h
net rate = 1/6 + 1/8 - 1/12 = (4 + 3 - 2)/24 = 5/24 per hour
time = 24/5 = 4.8 h = 4 h 48 min
\`\`\`

Man days

Work is proportional to people × days (× hours per day if given). M1 × D1 × H1 = M2 × D2 × H2 for the same job. 12 men take 10 days, so 8 days needs 12 × 10 / 8 = 15 men. Fewer days means more men, which is inverse proportion.

Worked example 1. A takes 10 days, B takes 15. They start together but A leaves after 2 days. How long does the whole job take? In 2 days they finish 2/6 = 1/3. B does the remaining 2/3 at 1/15 per day, which is 10 days. Total 12 days.

Worked example 2. A works alone for 4 days (A takes 10 days alone), then B (15 days alone) joins. A did 4/10. The remaining 0.6 at 1/6 per day takes 3.6 days. Total 7.6 days.

Worked example 3. 12 men working 8 hours a day finish in 10 days. How many days for 16 men working 6 hours a day? 12 × 8 × 10 = 960 man hours. 960 / (16 × 6) = 10 days.`,
    },
    {
      id: "apt-interest",
      title: "Simple and compound interest",
      minutes: 10,
      body: `Simple interest grows on the original principal only. Compound interest grows on principal plus past interest.

\`\`\`text
SI = P × R × T / 100
amount (CI) = P × (1 + R/100)^T
CI = amount - P
\`\`\`

Compounding more often

For half yearly compounding, halve the rate and double the periods. Quarterly: quarter the rate, four times the periods. 10000 at 10% compounded half yearly for one year is 10000 × 1.05² = 11025, an effective annual rate of 10.25%.

CI minus SI

For two years the difference is P × (R/100)². For three years it is P × (R/100)² × (3 + R/100). These save a lot of time.

\`\`\`text
P = 10000, R = 10%
2 years: 10000 × 0.01 = 100
3 years: 10000 × 0.01 × 3.1 = 310
check: 1.1³ = 1.331, CI = 3310, SI = 3000, difference 310
\`\`\`

The useful powers: 1.1² = 1.21, 1.1³ = 1.331, 1.05² = 1.1025, 1.2² = 1.44, 1.08² = 1.1664.

Doubling and tripling

- Under SI, money doubles when R × T = 100. Doubles in 8 years means R = 12.5%. Triples (needs 200% interest) in 16 years.
- Under CI, doubling repeats. If it doubles in 5 years, it is 4 times in 10 and 8 times in 15.
- Rule of 72: years to double is about 72 / R. At 8% that is 9 years (exact answer 9.006). Good for quick checks in finance interviews.

Worked example 1. Simple interest on 5000 at 8% a year for 3 years: 5000 × 8 × 3 / 100 = 1200. The compound interest would be 1298.56, which is the tempting wrong option.

Worked example 2. A sum doubles in 5 years at compound interest. In how many years does it become 8 times? 8 = 2³, so three doubling periods, 15 years.

Worked example 3. The difference between CI and SI on a sum for 2 years at 10% is 100. Find the sum. P × 0.01 = 100, so P = 10000.`,
    },
    {
      id: "apt-number",
      title: "Number theory basics",
      minutes: 14,
      body: `Number questions reward pattern spotting. Learn the divisibility rules, the LCM and HCF link, remainder cycles and last digit cycles.

Divisibility rules

- 2: last digit even. 5: last digit 0 or 5. 10: last digit 0.
- 4: last two digits divisible by 4. 8: last three digits divisible by 8.
- 3 and 9: digit sum divisible by 3 or 9.
- 6: divisible by 2 and 3. 12: by 3 and 4. Use coprime pairs for composites.
- 11: alternating digit sum (from the right, add, subtract, add...) is divisible by 11. 918082: (2 + 0 + 1) minus (8 + 8 + 9) = 3 minus 25 = -22, so yes.
- 7: double the last digit and subtract it from the rest. 343: 34 minus 6 = 28, which is divisible by 7.

LCM and HCF

- For two numbers, LCM × HCF = product of the numbers.
- LCM answers "when do things line up again" (bells ringing together, runners meeting at the start).
- HCF answers "largest equal size" (cutting rods into the longest equal pieces, packing into the biggest identical boxes).
- "Leaves remainder r when divided by each of a, b, c" means LCM(a, b, c) × k + r.

Number of divisors and trailing zeros

If n = p^a × q^b × r^c then n has (a + 1)(b + 1)(c + 1) divisors. 360 = 2³ × 3² × 5, so 4 × 3 × 2 = 24 divisors.

Trailing zeros of n! count factors of 5: floor(n/5) + floor(n/25) + floor(n/125) and so on. 100! has 20 + 4 = 24. 1000! has 200 + 40 + 8 + 1 = 249.

Remainders

Remainders multiply and add: (a × b) mod n = ((a mod n) × (b mod n)) mod n. For big powers, find a power that is 1 mod n and use it as a cycle.

\`\`\`text
2^100 mod 7
2^3 = 8 = 1 mod 7, so the cycle length is 3
100 = 3 × 33 + 1, so 2^100 = (2^3)^33 × 2 = 1 × 2 = 2 mod 7
\`\`\`

Fermat's little theorem gives a cycle for free when p is prime: a^(p-1) = 1 mod p if p does not divide a. So 3^6 = 1 mod 7.

Last digit cycles

Last digits of powers repeat with period 4 (or less).

\`\`\`text
2: 2 4 8 6      3: 3 9 7 1      7: 7 9 3 1      8: 8 4 2 6
4: 4 6          9: 9 1          0 1 5 6: always themselves
\`\`\`

Take the exponent mod 4 (use 4 when it is 0) and read the cycle.

Worked example 1. Last digit of 7^2026. 2026 mod 4 = 2, so the second entry of 7, 9, 3, 1, which is 9.

Worked example 2. Smallest number that leaves remainder 2 when divided by 3, 4, 5 and 6. LCM is 60, so 62.

Worked example 3. Two numbers have HCF 12 and LCM 360. One is 72. The other is 12 × 360 / 72 = 60.`,
    },
    {
      id: "apt-pnc",
      title: "Permutations and combinations",
      minutes: 15,
      body: `Counting questions are about choosing the right model. Ask two things: does order matter, and can things repeat?

Fundamental counting

If step one has m ways and step two has n ways, together they have m × n. If you choose one path or the other (not both), add. A 4 character code with 26 letters then 3 digits has 26 × 10³ = 26000 options.

Arrangements

- n distinct things in a row: n!
- Choose and arrange r of n: \`P(n, r) = n! / (n - r)!\`
- Choose r of n, order ignored: \`C(n, r) = n! / (r! (n - r)!)\`
- Arrangements with repeated letters: n! divided by the factorial of each repeat count. MISSISSIPPI has 11 letters with I×4, S×4, P×2, so 11! / (4! 4! 2!) = 34650.

Together and apart

To keep two people together, glue them into one block, arrange, then multiply by 2 for the order inside the block. 5 people in a row with A and B together: 2 × 4! = 48. Apart: 5! minus 48 = 72. "Apart" is almost always easiest as total minus together.

Circular arrangements

Rotations are the same, so fix one person and arrange the rest: \`(n - 1)!\`. Six people at a round table: 5! = 120. If flipping over is also the same (a necklace or a key ring), divide by 2: 60.

Stars and bars

The number of ways to split n identical items among k people (zero allowed) is \`C(n + k - 1, k - 1)\`. That is also the number of non negative integer solutions of x1 + ... + xk = n.

\`\`\`text
x + y + z = 10, each at least 0: C(12, 2) = 66
each at least 1: give one to each first, then split 7: C(9, 2) = 36
\`\`\`

At least one (use the complement)

"At least one" almost always means total minus none. Committees of 4 from 6 men and 4 women with at least one woman: C(10, 4) minus C(6, 4) = 210 minus 15 = 195.

The tempting wrong method is "pick 1 woman, then any 3 of the remaining 9": 4 × C(9, 3) = 336. It overcounts every committee with two or more women, since each one gets counted once per woman you could have picked first.

Other quick ones

- Handshakes among n people: C(n, 2). 10 people: 45.
- Diagonals of an n sided polygon: \`n(n - 3)/2\`.
- Lattice paths moving only right or up on an a by b grid: C(a + b, a). A 4 by 3 grid has C(7, 3) = 35.

Worked example 1. Arrangements of BANANA. 6 letters with A×3, N×2: 720 / (6 × 2) = 60.

Worked example 2. Arrangements of MISSISSIPPI with all four S together. Treat SSSS as one tile, so 8 tiles with I×4 and P×2: 8! / (4! 2!) = 840.

Worked example 3. Six people at a round table, A and B must not sit together. Total 5! = 120. Together: glue A and B, so 5 units in a circle give 4! = 24, times 2 for their order is 48. Apart: 120 minus 48 = 72.`,
    },
    {
      id: "apt-prob",
      title: "Probability rules, conditional and Bayes",
      minutes: 16,
      body: `Probability is counting with a denominator. When outcomes are equally likely, P = favourable / total. Everything else is a handful of rules.

Complement

P(at least one) = 1 minus P(none). This is the most useful move in the whole topic.

\`\`\`text
at least one six in 4 rolls
P(no six) = (5/6)^4 = 625/1296
P(at least one) = 671/1296 = 0.518
\`\`\`

The wrong move is 4 × 1/6 = 2/3. Adding only works for events that cannot happen together, and two rolls can both be sixes.

Independent and dependent

- Independent events (separate dice, draws with replacement): P(A and B) = P(A) × P(B).
- Dependent events (draws without replacement): multiply by the updated probability. Two aces in a row from a deck: 4/52 × 3/51 = 1/221.
- Or rule: P(A or B) = P(A) + P(B) minus P(A and B). For independent A and B with 0.3 and 0.4: 0.3 + 0.4 minus 0.12 = 0.58.

A neat trick for "same" questions: fix the first item, then ask about the second. Two cards drawn from a deck are the same suit with probability 12/51 = 4/17, because whatever the first card is, 12 of the remaining 51 match it.

Conditional probability

P(A given B) = P(A and B) / P(B). In practice, shrink the sample space to the outcomes where B happened and count again.

\`\`\`text
family with two children, at least one is a boy
sample space: BB, BG, GB  (GG is out)
P(both boys) = 1/3
if instead "the older child is a boy": BB, BG, so 1/2
\`\`\`

Bayes' theorem

P(A given B) = P(B given A) × P(A) / P(B). The cleanest way to do it under pressure is with natural frequencies, imagining a concrete population.

\`\`\`text
disease affects 1% of people
test catches 99% of sick people (sensitivity)
test wrongly flags 5% of healthy people (false positive rate)

imagine 10000 people
sick: 100, of whom 99 test positive
healthy: 9900, of whom 495 test positive
P(sick given positive) = 99 / (99 + 495) = 99/594 = 1/6, about 17%
\`\`\`

Most people guess 99% or 95%. The low base rate means false positives swamp true positives. Interviewers love this because it tests whether you reason or pattern match. A second independent positive test uses 1/6 as the new prior and gives about 80%.

Classic puzzles

- Monty Hall: you pick one of three doors, the host (who knows where the car is) opens a goat door and offers a switch. Switching wins 2/3. Your first pick was right 1/3 of the time and the host's action does not change that, so the other closed door holds the remaining 2/3.
- Birthday problem: with 23 people, the chance that two share a birthday is 50.7%. Compute 1 minus (365/365 × 364/365 × ... × 343/365). It is high because there are C(23, 2) = 253 pairs, not 23.
- Two dice summing to 7: 6 of 36 outcomes, so 1/6. The 11 possible sums are not equally likely.

Worked example 1. Probability of at least one ace when drawing 2 cards. None: C(48, 2)/C(52, 2) = 1128/1326. So at least one is 198/1326 = 33/221, about 0.149.

Worked example 2. de Méré's bet: at least one double six in 24 rolls of two dice. 1 minus (35/36)^24 = 0.491, just under even. That is why he lost money on it.

Worked example 3. How many people must you meet for a better than even chance that someone shares your birthday? Need 1 minus (364/365)^n above 0.5, which first happens at n = 253.`,
    },
    {
      id: "apt-expect",
      title: "Expected value and quant puzzles",
      minutes: 16,
      body: `This lesson is the heart of quant phone screens at places like Citadel, Jane Street and Goldman. They care less about the final number than whether you set it up cleanly and say your reasoning out loud.

Expected value

E[X] = sum of value × probability. A fair die has E = 3.5. For a bet, compute expected payout minus cost. If a game pays 3 times the face of one die and costs 10, the expectation is 3 × 3.5 minus 10 = 0.5, so it is favourable.

Linearity of expectation

E[X + Y] = E[X] + E[Y] always, even when X and Y are dependent. This is the most powerful tool in puzzle interviews. Write a messy count as a sum of indicator variables (1 if something happens, 0 if not) and add their probabilities.

\`\`\`text
n people each grab a random hat. Expected number with their own hat?
X_i = 1 if person i gets their own hat, P = 1/n
E[total] = n × 1/n = 1   (for any n)
\`\`\`

Note the difference: the expected number of matches is 1, but the probability of zero matches tends to 1/e, about 0.368.

Geometric distribution (waiting for a success)

If each trial succeeds with probability p, the expected number of trials until the first success is 1/p. Expected rolls to get a 6 is 6. Expected flips to get heads is 2.

Prove it with a first step equation, which is the technique interviewers want to see:

\`\`\`text
E = 1 + (5/6) × E      (one roll, and with prob 5/6 you start over)
E/6 = 1, so E = 6
\`\`\`

States and first step analysis

For patterns, define one unknown per state of progress.

\`\`\`text
expected flips to get HH
E0 = from scratch, E1 = just saw one H
E0 = 1 + 0.5 E1 + 0.5 E0
E1 = 1 + 0.5 × 0 + 0.5 E0
solve: E1 = 4, E0 = 6

expected flips to get HT is 4
once you have an H, a T finishes and another H keeps you in place
\`\`\`

HH takes longer than HT because a failed HH (you get HT) throws you all the way back, while a failed HT (you get HH) keeps your progress.

Coupon collector

Expected rolls to see all six faces: 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 6 × (1 + 1/2 + ... + 1/6) = 14.7. Each new face is a geometric wait with a smaller success chance.

Optimal stopping

Roll a die, and you may roll once more and keep the second roll. Keep the first roll if it beats the value of rolling again (3.5), so keep 4, 5 or 6. Value = (4 + 5 + 6)/6 + (3/6) × 3.5 = 2.5 + 1.75 = 4.25. With two rerolls, keep only 5 or 6 on the first roll (since 4 is below 4.25): value 14/3, about 4.67.

Symmetry puzzles

Ants on a triangle: three ants at the corners each pick a random direction along an edge. They avoid collision only if all go clockwise or all go counterclockwise, 2 of 8 cases. Collision probability 3/4. For n ants on an n sided polygon, no collision is 2/2^n.

Worked example 1. Expected value of the larger of two dice. P(max ≤ k) = (k/6)², so P(max = k) = (2k minus 1)/36. The sum gives 161/36, about 4.47.

Worked example 2. Expected number of distinct faces in 6 rolls. By linearity, each face appears with probability 1 minus (5/6)^6, so the answer is 6 × (1 minus (5/6)^6) = 3.99.

Worked example 3. Expected rolls until two sixes in a row. Same state method as HH with p = 1/6: 1/p + 1/p² = 6 + 36 = 42.`,
    },
    {
      id: "apt-logic",
      title: "Logical reasoning, data interpretation and test strategy",
      minutes: 14,
      body: `This last section mixes the non quant parts of aptitude tests with the habits that decide your score more than raw skill does.

Number series

Check in this order, and stop at the first that fits:
- Differences (and differences of differences). 2, 6, 12, 20, 30: differences 4, 6, 8, 10, so next is 42 (these are n(n + 1)).
- Ratios. 3, 6, 12, 24: times 2.
- Times and plus mixes. 3, 5, 9, 17, 33: each is double the last minus 1, so 65.
- Squares, cubes and primes near the terms. 2, 5, 10, 17, 26 is n² + 1.
- Two interleaved series, when odd and even positions behave differently.
- Fibonacci style, each term the sum of the two before.

Seating and arrangement puzzles

Draw the seats. Place the fixed facts first (someone in the middle, someone at an end), then the "immediately next to" facts, then use negative clues to eliminate. If two cases survive, carry both until one breaks. Never try to hold it in your head.

Syllogisms

Use quick Venn sketches. Rules that cover most questions:
- "All A are B" lets you conclude "Some B are A", not "All B are A".
- "Some A are B" lets you conclude "Some B are A".
- Two "some" statements, or "all A are B" plus "some B are C", give no definite link between A and C.

Clocks

Angle between the hands at H:M is |30H minus 5.5M| degrees (take 360 minus that if it is over 180). At 3:15 it is |90 minus 82.5| = 7.5 degrees, not zero, because the hour hand has moved a quarter of the way to 4. The hands overlap 11 times in 12 hours.

Reading charts fast

- Read the title, axes and units before the numbers. Thousands versus millions is a common trap.
- Approximate first. If the options are 18%, 25%, 32% and 40%, you do not need the third decimal.
- Percent growth uses the earlier year as the base. 300 to 330 is 10%. 240 to 330 over two years is 37.5%, not the sum of the yearly rates.
- Pie charts: degrees / 360 gives the share. A 54 degree slice is 15%.
- When several questions use one chart, compute the totals once and reuse them.

Test taking strategy

- Know your budget. 40 questions in 45 minutes is about 67 seconds each. Glance at the timer every 10 questions, not every question.
- Skip and return. If a question has not started to crack after about twice your budget, flag it and move on. A hard question and an easy one usually score the same.
- Work from the options. Plug the choices back in, starting with a middle value so you learn which direction to go. Check units and rough size to eliminate two options before doing any real math.
- Guess intelligently. With no negative marking, never leave a blank. With a penalty, compute the expectation. If right is +1 and wrong is -1/4 with 4 options, a blind guess is worth 1/4 minus 3/4 × 1/4 = 1/16, still positive. Eliminating one option raises it to 1/3 minus 2/3 × 1/4 = 1/6.
- Watch the wording. "Not", "except", "at least", "exactly" and "approximately" change the answer more than the numbers do.

Worked example 1. Five friends P, Q, R, S, T sit in a row. R is in the middle, P is at an end, Q is immediately right of R, T is not next to Q, and S is not at an end. Seat 3 is R and seat 4 is Q. T cannot be in 3 or 5, so T is in 1 or 2. S cannot be at an end, so S is in 2 and that forces T into 1 and P into 5. Order from left: T, S, R, Q, P.

Worked example 2. Statements: all coders are gamers, some gamers are chess players. Does "some coders are chess players" follow? No, the chess playing gamers might all be non coders. Does "some chess players are gamers" follow? Yes, it is just the second statement turned around.

Worked example 3. The angle at 9:40. |30 × 9 minus 5.5 × 40| = |270 minus 220| = 50 degrees.`,
    },
  ],
  qa: [
    {
      id: "apt-qa-near100",
      lesson: "apt-mental",
      level: 1,
      q: "Work out 98 × 97 in your head.",
      a: "Both numbers are just under 100, so I work with their distances, minus 2 and minus 3. Cross subtracting gives 98 minus 3 = 95 for the first part. Multiplying the distances gives 6, written as 06. So the answer is 9506.",
      follow: { q: "Now do 103 × 96.", a: "Distances are plus 3 and minus 4. First part 103 minus 4 = 99, last part is 3 × (minus 4) = minus 12, so 9900 minus 12 = 9888." },
    },
    {
      id: "apt-qa-squares",
      lesson: "apt-mental",
      level: 1,
      q: "Square 85 and 46 quickly.",
      a: "For 85, a number ending in 5, I multiply 8 by 9 to get 72 and append 25, giving 7225. For 46, I use the near 50 trick. It is 4 below 50, so the hundreds part is 25 minus 4 = 21 and the last two digits are 4² = 16. That gives 2116.",
      follow: { q: "What is 996²?", a: "Base 1000 with distance minus 4. The front is 996 minus 4 = 992 and the back is 16 written as three digits, 016, so 992016." },
    },
    {
      id: "apt-qa-estimate",
      lesson: "apt-mental",
      level: 2,
      q: "Estimate 19.8% of 4960 without a calculator.",
      a: "19.8% is 20% minus 0.2%. 20% of 4960 is 992, and 0.2% of it is about 9.9. So the answer is about 982, and the exact value is 982.08. I would round the easy way first and then correct, rather than multiplying 0.198 out.",
      follow: { q: "What are 1/7 and 3/7 as percents?", a: "1/7 is about 14.29%, and 3/7 is three times that, about 42.86%." },
    },
    {
      id: "apt-qa-succ",
      lesson: "apt-percent",
      level: 1,
      q: "A price goes up 20% and then down 20%. What is the net change?",
      a: "Percent changes multiply, they do not add. The factors are 1.2 and 0.8, and 1.2 × 0.8 = 0.96. So the price ends 4% lower than it started. The drop is bigger because the 20% decrease is taken on a larger base.",
      follow: { q: "What about three successive 10% increases?", a: "1.1³ = 1.331, so a 33.1% increase, not 30%." },
    },
    {
      id: "apt-qa-reverse",
      lesson: "apt-percent",
      level: 2,
      q: "A bill including 15% tax comes to 2300. What was the amount before tax?",
      a: "The 15% was on the pre tax amount, so 2300 is 1.15 times the original. Dividing, 2300 / 1.15 = 2000. Taking 15% off 2300 (giving 1955) is the common mistake because it uses the wrong base.",
      follow: { q: "After a 20% discount an item costs 480. What percent increase takes 480 back to the original price?", a: "The original is 480 / 0.8 = 600. The rise is 120 on a base of 480, which is 25%." },
    },
    {
      id: "apt-qa-consume",
      lesson: "apt-percent",
      level: 2,
      q: "The price of sugar rises 25%. By how much must a family cut consumption to keep its spending the same?",
      a: "Spending is price times quantity, so if price is multiplied by 1.25, quantity must be multiplied by 1/1.25 = 0.8. That is a 20% cut. The general rule is r / (100 + r), here 25/125.",
      follow: { q: "And if the price rises 50%?", a: "50/150, so a 33.33% cut in consumption." },
    },
    {
      id: "apt-qa-markup",
      lesson: "apt-profit",
      level: 1,
      q: "A shopkeeper marks goods 40% above cost and gives a 25% discount. Profit or loss, and how much?",
      a: "I chain the factors. Marking up gives 1.4 times cost, and the discount keeps 0.75 of that, so the selling price is 1.4 × 0.75 = 1.05 times cost. That is a 5% profit. Subtracting 25 from 40 to get 15% is wrong because the discount is on the higher marked price.",
      follow: { q: "What discount would make him break even?", a: "He needs 1.4 × (1 minus d) = 1, so 1 minus d = 1/1.4, which gives d = 2/7, about 28.57%." },
    },
    {
      id: "apt-qa-twoitems",
      lesson: "apt-profit",
      level: 2,
      q: "Two phones sell for 1200 each, one at a 20% profit and one at a 20% loss. Net result?",
      a: "The costs are different, so the percents do not cancel. The first cost 1200 / 1.2 = 1000 and the second cost 1200 / 0.8 = 1500. Total cost 2500 against revenue 2400 is a loss of 100, which is 4%. The shortcut for equal selling prices is a loss of x²/100 percent.",
      follow: { q: "Same setup with 25% profit and 25% loss?", a: "A loss of 25²/100 = 6.25%." },
    },
    {
      id: "apt-qa-dealer",
      lesson: "apt-profit",
      level: 2,
      q: "A dealer claims to sell at cost but uses a 900 g weight instead of 1 kg. What is his profit percent?",
      a: "For every 900 g he actually hands over, he charges for 1000 g. So he gains 100 on goods that cost him 900, which is 100/900 = 11.11%. The base is the 900 g he really gives, which is why the answer is not 10%.",
      follow: { q: "If he also marks prices 10% above cost, what is his total gain?", a: "The factors multiply: 1.1 × 1000/900 = 1.2222, so a 22.22% gain." },
    },
    {
      id: "apt-qa-partner",
      lesson: "apt-ratio",
      level: 1,
      q: "A invests 6000 for a year and B invests 8000 for 6 months. How do they split a profit of 25000?",
      a: "Profit splits by capital times time. A has 6000 × 12 = 72000 and B has 8000 × 6 = 48000, so the ratio is 3:2. A gets 15000 and B gets 10000. Splitting 6:8 by capital alone ignores that B was in for half the time.",
      follow: { q: "What if B had stayed for 9 months instead?", a: "B would have 8000 × 9 = 72000, matching A, so they split it evenly, 12500 each." },
    },
    {
      id: "apt-qa-allig",
      lesson: "apt-ratio",
      level: 2,
      q: "In what ratio should rice at 40 per kg be mixed with rice at 55 per kg to get a mix worth 45 per kg?",
      a: "I use alligation. The cheap rice gets the distance from the dear price to the target, 55 minus 45 = 10, and the dear rice gets 45 minus 40 = 5. So cheap to dear is 10:5 = 2:1. That makes sense because 45 is closer to 40, so you need more of the cheap one.",
      follow: { q: "How much of the 55 rice goes with 20 kg of the 40 rice?", a: "The ratio is 2:1, so 10 kg." },
    },
    {
      id: "apt-qa-replace",
      lesson: "apt-ratio",
      level: 3,
      q: "A 40 L can of milk has 4 L removed and replaced with water, three times. How much milk is left?",
      a: "Each round keeps 36/40 = 0.9 of whatever milk is in the can, because you remove a mixture, not pure milk. After three rounds that is 40 × 0.9³ = 40 × 0.729 = 29.16 L. Subtracting 4 L three times and getting 28 L is the trap.",
      follow: { q: "What is the ratio of milk to water at the end?", a: "Milk 29.16 and water 10.84, which is 729:271." },
    },
    {
      id: "apt-qa-ratio3",
      lesson: "apt-ratio",
      level: 1,
      q: "a:b = 2:3 and b:c = 4:5. If a + b + c = 175, find c.",
      a: "I make b match. Scaling the first ratio by 4 gives 8:12 and the second by 3 gives 12:15, so a:b:c = 8:12:15. That is 35 parts, so one part is 175/35 = 5. c is 15 parts, which is 75.",
      follow: { q: "What is a:c directly?", a: "8:15." },
    },
    {
      id: "apt-qa-batsman",
      lesson: "apt-avg",
      level: 1,
      q: "A batter averages 40 over 10 innings and scores 95 in the 11th. What is the new average?",
      a: "I switch to totals. The old total is 400, the new total is 495, and 495/11 = 45. A quick check: the 95 is 55 above the old average, and spreading 55 over 11 innings raises the average by 5.",
      follow: { q: "What score in the 11th would make the average exactly 42?", a: "Needs a total of 42 × 11 = 462, so 462 minus 400 = 62." },
    },
    {
      id: "apt-qa-weighted",
      lesson: "apt-avg",
      level: 2,
      q: "Class A has 30 students averaging 70 and class B has 20 averaging 80. What is the combined average?",
      a: "Weight by size. Totals are 2100 and 1600, so 3700 over 50 students gives 74. The plain average of 70 and 80 would be 75, but the larger class pulls the answer toward 70.",
      follow: { q: "If the combined average of 50 is 76 and class B (20 students) averages 80, what does class A average?", a: "Total 3800 minus 1600 = 2200 over 30 students, about 73.33." },
    },
    {
      id: "apt-qa-roundtrip",
      lesson: "apt-tsd",
      level: 1,
      q: "You drive to a city at 60 km/h and come back at 40 km/h. What is your average speed?",
      a: "Average speed is total distance over total time, not the mean of the speeds. For equal distances it is 2ab/(a + b) = 2 × 60 × 40 / 100 = 48 km/h. You can check with a 120 km trip: 2 hours out, 3 hours back, 240 km in 5 hours is 48.",
      follow: { q: "Three equal legs at 20, 30 and 60 km/h?", a: "Harmonic mean, 3 / (1/20 + 1/30 + 1/60) = 3 / 0.1 = 30 km/h." },
    },
    {
      id: "apt-qa-train",
      lesson: "apt-tsd",
      level: 1,
      q: "A 180 m train at 72 km/h crosses a 220 m platform. How long does it take?",
      a: "First convert, 72 km/h is 20 m/s. The train has to cover its own length plus the platform, 400 m. So the time is 400 / 20 = 20 seconds.",
      follow: { q: "How long to pass a man walking toward it at 18 km/h?", a: "Relative speed 90 km/h = 25 m/s, and it covers just its own length, so 180/25 = 7.2 seconds." },
    },
    {
      id: "apt-qa-twotrains",
      lesson: "apt-tsd",
      level: 2,
      q: "Trains of 120 m and 80 m run at 50 and 40 km/h on parallel tracks. How long do they take to pass each other if they go opposite ways, and if they go the same way?",
      a: "They need to cover 200 m, the sum of their lengths. Opposite ways, the relative speed is 90 km/h, which is 25 m/s, so 8 seconds. Same way, it is 10 km/h, which is 25/9 m/s, so 200 × 9/25 = 72 seconds.",
      follow: { q: "Why do people often get 2.2 seconds for the first part?", a: "They divide 200 m by 90 without converting km/h to m/s." },
    },
    {
      id: "apt-qa-boat",
      lesson: "apt-tsd",
      level: 2,
      q: "A boat does 15 km/h downstream and 9 km/h upstream. Find the boat speed and the stream speed.",
      a: "Downstream is boat plus stream and upstream is boat minus stream. Adding and halving gives the boat, (15 + 9)/2 = 12 km/h. Subtracting and halving gives the stream, (15 minus 9)/2 = 3 km/h.",
      follow: { q: "How long is a 36 km trip downstream and back?", a: "36/15 + 36/9 = 2.4 + 4 = 6.4 hours." },
    },
    {
      id: "apt-qa-fly",
      lesson: "apt-tsd",
      level: 2,
      q: "Two cyclists start 300 km apart and ride toward each other at 60 and 40 km/h. A fly starts at one and flies back and forth between them at 100 km/h until they meet. How far does the fly travel?",
      a: "Do not sum the infinite series. The cyclists close the gap at 100 km/h, so they meet in 3 hours. The fly flies the whole time at 100 km/h, so it covers 300 km. The point of the question is spotting the shortcut.",
      follow: { q: "Where do the cyclists meet?", a: "The faster one covers 60 × 3 = 180 km from its start, the slower one 120 km." },
    },
    {
      id: "apt-qa-together",
      lesson: "apt-work",
      level: 1,
      q: "A can do a job in 10 days and B in 15 days. How long together?",
      a: "I convert to rates. A does 1/10 per day and B does 1/15, so together 1/10 + 1/15 = 1/6 per day, which means 6 days. With the LCM trick, call the job 30 units: A does 3 a day, B does 2, together 5, so 6 days.",
      follow: { q: "They start together but A leaves after 2 days. When does the job finish?", a: "In 2 days they do 1/3. B does the remaining 2/3 at 1/15 per day, taking 10 more days, so 12 days in total." },
    },
    {
      id: "apt-qa-pipes",
      lesson: "apt-work",
      level: 2,
      q: "Pipe A fills a tank in 6 hours, pipe B in 8 hours, and pipe C empties it in 12 hours. All open together, how long to fill it?",
      a: "Rates add, with the outlet negative. 1/6 + 1/8 minus 1/12 is (4 + 3 minus 2)/24 = 5/24 per hour. So the tank fills in 24/5 = 4.8 hours, which is 4 hours 48 minutes.",
      follow: { q: "The tank is half full with only A and C open. How long to fill it?", a: "Net rate is 1/6 minus 1/12 = 1/12 per hour, and half a tank at that rate is 6 hours." },
    },
    {
      id: "apt-qa-mandays",
      lesson: "apt-work",
      level: 1,
      q: "12 men build a wall in 10 days. How many men are needed to build it in 8 days?",
      a: "The total work is 12 × 10 = 120 man days. Spread over 8 days that needs 120/8 = 15 men. It is inverse proportion, so fewer days means more men.",
      follow: { q: "12 men working 8 hours a day take 10 days. How long for 16 men working 6 hours a day?", a: "12 × 8 × 10 = 960 man hours, and 960 / (16 × 6) = 10 days." },
    },
    {
      id: "apt-qa-cisi",
      lesson: "apt-interest",
      level: 2,
      q: "What is the difference between compound and simple interest on 10000 at 10% for 2 years?",
      a: "For 2 years the difference is P × (R/100)², which is 10000 × 0.01 = 100. You can see why: compound interest is 2100 and simple interest is 2000. The extra 100 is the interest earned in year two on the first year's interest.",
      follow: { q: "And for 3 years?", a: "P × (R/100)² × (3 + R/100) = 10000 × 0.01 × 3.1 = 310." },
    },
    {
      id: "apt-qa-double",
      lesson: "apt-interest",
      level: 1,
      q: "Money doubles in 5 years at compound interest. When does it become 8 times?",
      a: "Under compound interest each 5 year block doubles the amount again. 8 is 2³, so it takes three blocks, 15 years. Under simple interest that reasoning does not work, because the growth is linear.",
      follow: { q: "Under simple interest money doubles in 8 years. When does it triple?", a: "Doubling means 100% interest in 8 years. Tripling needs 200%, so 16 years." },
    },
    {
      id: "apt-qa-rule72",
      lesson: "apt-interest",
      level: 2,
      q: "Roughly how long does money take to double at 8% a year compounded, and what is 10% compounded half yearly as an effective annual rate?",
      a: "The rule of 72 says about 72/8 = 9 years, and the exact answer is 9.006, so the rule is very good near 8%. For half yearly compounding, the rate per half year is 5%, and 1.05² = 1.1025. So the effective annual rate is 10.25%.",
      follow: { q: "What does 10000 grow to in a year at 10% compounded half yearly?", a: "10000 × 1.1025 = 11025." },
    },
    {
      id: "apt-qa-lastdigit",
      lesson: "apt-number",
      level: 1,
      q: "What is the last digit of 7^2026?",
      a: "Last digits of powers of 7 cycle 7, 9, 3, 1 with period 4. 2026 divided by 4 leaves remainder 2, so I take the second entry, which is 9.",
      follow: { q: "Last digit of 2^2026 + 3^2026?", a: "2026 mod 4 is 2, so 2^2026 ends in 4 and 3^2026 ends in 9. Their sum ends in 3." },
    },
    {
      id: "apt-qa-remainder",
      lesson: "apt-number",
      level: 2,
      q: "Find the remainder when 2^100 is divided by 7.",
      a: "I look for a small power that is 1 mod 7. 2³ = 8, which is 1 mod 7. 100 = 3 × 33 + 1, so 2^100 = (2³)^33 × 2, which is 1 × 2 = 2 mod 7.",
      follow: { q: "What about 3^100 mod 7?", a: "By Fermat, 3^6 is 1 mod 7. 100 mod 6 is 4, and 3^4 = 81, which is 4 mod 7." },
    },
    {
      id: "apt-qa-zeros",
      lesson: "apt-number",
      level: 2,
      q: "How many trailing zeros does 100! have?",
      a: "Each zero needs a factor of 10, and there are far more 2s than 5s, so I count 5s. floor(100/5) = 20 and floor(100/25) = 4, and 125 is past 100. So 24 trailing zeros. Counting only multiples of 5 and getting 20 misses that 25, 50, 75 and 100 each give two 5s.",
      follow: { q: "And 1000!?", a: "200 + 40 + 8 + 1 = 249." },
    },
    {
      id: "apt-qa-lcmrem",
      lesson: "apt-number",
      level: 2,
      q: "What is the smallest number that leaves remainder 2 when divided by 3, 4, 5 and 6?",
      a: "Numbers that leave the same remainder r for each divisor are of the form LCM × k + r. The LCM of 3, 4, 5 and 6 is 60. The smallest is 60 + 2 = 62 (k = 0 gives 2, which is usually excluded since it is less than the divisors).",
      follow: { q: "Smallest such number that is also divisible by 7?", a: "Try 60k + 2 for k = 1, 2, 3: 62, 122, 182. 182 = 7 × 26, so 182." },
    },
    {
      id: "apt-qa-miss",
      lesson: "apt-pnc",
      level: 1,
      q: "How many arrangements are there of the letters of MISSISSIPPI?",
      a: "There are 11 letters, with I four times, S four times and P twice. Permutations with repeats divide out the repeats, so 11! / (4! × 4! × 2!) = 34650.",
      follow: { q: "How many have all four S together?", a: "Glue SSSS into one tile, giving 8 tiles with I four times and P twice: 8! / (4! × 2!) = 840." },
    },
    {
      id: "apt-qa-stars",
      lesson: "apt-pnc",
      level: 2,
      q: "How many ways can you give 10 identical candies to 3 kids, if a kid can get none?",
      a: "This is stars and bars. You arrange 10 candies and 2 dividers in a row, which is C(12, 2) = 66. In general, n identical items to k people is C(n + k minus 1, k minus 1).",
      follow: { q: "What if every kid must get at least one?", a: "Hand out one each first, then split the remaining 7 freely: C(9, 2) = 36." },
    },
    {
      id: "apt-qa-committee",
      lesson: "apt-pnc",
      level: 2,
      q: "From 6 men and 4 women, how many committees of 4 have at least one woman?",
      a: "I use the complement. All committees are C(10, 4) = 210 and all men committees are C(6, 4) = 15, so 210 minus 15 = 195. The tempting method of picking one woman and then any 3 others gives 4 × C(9, 3) = 336, which overcounts committees with several women.",
      follow: { q: "How many have exactly two women?", a: "C(4, 2) × C(6, 2) = 6 × 15 = 90." },
    },
    {
      id: "apt-qa-circle",
      lesson: "apt-pnc",
      level: 3,
      q: "Six people sit at a round table. How many seatings are there, and how many keep A and B apart?",
      a: "Rotations are the same seating, so I fix one person and arrange the other 5: 5! = 120. For A and B together, glue them into one unit, so 5 units around the table give 4! = 24, times 2 for their order, which is 48. Apart is 120 minus 48 = 72.",
      follow: { q: "How many ways to make a necklace from 6 different beads?", a: "Flips are also the same, so 120/2 = 60." },
    },
    {
      id: "apt-qa-sixin4",
      lesson: "apt-prob",
      level: 1,
      q: "What is the probability of at least one six in four rolls of a die?",
      a: "At least one is 1 minus none. The chance of no six in four rolls is (5/6)^4 = 625/1296. So the answer is 671/1296, about 0.518. Saying 4 × 1/6 = 2/3 is wrong because it double counts outcomes with more than one six.",
      follow: { q: "What about at least one double six in 24 rolls of two dice?", a: "1 minus (35/36)^24, about 0.491, just under one half. This is the de Méré paradox." },
    },
    {
      id: "apt-qa-suit",
      lesson: "apt-prob",
      level: 1,
      q: "You draw two cards from a standard deck. What is the probability they are the same suit?",
      a: "The first card can be anything. After it, 51 cards remain and 12 of them share its suit. So the probability is 12/51 = 4/17, about 0.235. Answering 1/4 assumes replacement.",
      follow: { q: "Probability both are aces?", a: "4/52 × 3/51 = 1/221." },
    },
    {
      id: "apt-qa-monty",
      lesson: "apt-prob",
      level: 2,
      q: "Explain the Monty Hall problem. Should you switch?",
      a: "Yes, switching wins 2/3 of the time. Your first pick is right 1/3 of the time. The host knows where the car is and always opens a goat door, so his action gives no new information about your door. All of the remaining 2/3 moves onto the other closed door. It only works because the host knowingly avoids the car.",
      follow: { q: "With 100 doors where the host opens 98 goat doors, what does switching win?", a: "99/100, since your first pick is right only 1/100 of the time." },
    },
    {
      id: "apt-qa-bayes",
      lesson: "apt-prob",
      level: 3,
      q: "A disease affects 1% of people. A test catches 99% of cases and has a 5% false positive rate. You test positive. What is the chance you are sick?",
      a: "I imagine 10000 people. 100 are sick and 99 of them test positive. Of the 9900 healthy people, 5% or 495 also test positive. So among 594 positives only 99 are sick, which is 1/6, about 17%. The low base rate means false positives outnumber true positives.",
      follow: { q: "You take a second independent test and it is also positive. Now what?", a: "Use 1/6 as the new prior. 99 × (1/6) against 5 × (5/6) gives 99/124, about 80%." },
    },
    {
      id: "apt-qa-boys",
      lesson: "apt-prob",
      level: 2,
      q: "A family has two children and at least one is a boy. What is the probability both are boys?",
      a: "The equally likely outcomes are BB, BG, GB and GG. The condition removes GG, leaving three. Only one is BB, so the answer is 1/3. People say 1/2 because they treat \"at least one is a boy\" as naming a specific child.",
      follow: { q: "If instead the older child is a boy?", a: "Then the sample space is BB and BG, so 1/2." },
    },
    {
      id: "apt-qa-birthday",
      lesson: "apt-prob",
      level: 2,
      q: "How many people do you need for a better than even chance that two share a birthday?",
      a: "23. The chance nobody shares is 365/365 × 364/365 × ... × 343/365, which drops just below one half at 23 people, giving 50.7% for a shared birthday. It is surprising because the count that matters is pairs, and 23 people make 253 pairs.",
      follow: { q: "How many for an even chance that someone shares your birthday?", a: "You need 1 minus (364/365)^n above 0.5, which takes 253 people." },
    },
    {
      id: "apt-qa-roll6",
      lesson: "apt-expect",
      level: 1,
      q: "What is the expected number of die rolls to get a 6?",
      a: "Each roll succeeds with probability 1/6, so this is geometric and the expectation is 1/p = 6. To show it, let E be the answer. You roll once, and with probability 5/6 you are back where you started, so E = 1 + (5/6)E, which gives E = 6.",
      follow: { q: "Expected rolls to get two sixes in a row?", a: "With E0 from scratch and E1 after one six, solving the states gives 1/p + 1/p² = 6 + 36 = 42." },
    },
    {
      id: "apt-qa-hh",
      lesson: "apt-expect",
      level: 3,
      q: "What is the expected number of fair coin flips to get two heads in a row?",
      a: "I set up states. E0 is from scratch and E1 is after a single H. E0 = 1 + 0.5 E1 + 0.5 E0, and E1 = 1 + 0.5 × 0 + 0.5 E0. Solving gives E1 = 4 and E0 = 6. So the answer is 6.",
      follow: { q: "How about heads followed by tails?", a: "4. Once you have an H, a T finishes and another H keeps you one step away, so you never lose progress." },
    },
    {
      id: "apt-qa-ants",
      lesson: "apt-expect",
      level: 1,
      q: "Three ants sit at the corners of a triangle. Each picks a random direction and walks along an edge. What is the chance they do not collide?",
      a: "There are 2³ = 8 equally likely direction choices. The only collision free ones are all clockwise and all counterclockwise. So no collision is 2/8 = 1/4, and collision is 3/4.",
      follow: { q: "What about four ants on a square?", a: "Same logic, 2 safe cases out of 16, so collision is 7/8. For n ants it is 1 minus 2/2^n." },
    },
    {
      id: "apt-qa-reroll",
      lesson: "apt-expect",
      level: 3,
      q: "You roll a die and win its face value in dollars, but you may reroll once and must keep the second roll. What is the game worth with optimal play?",
      a: "Work backward. If you reroll, you expect 3.5. So keep the first roll if it is 4, 5 or 6 and reroll on 1, 2 or 3. The value is (4 + 5 + 6)/6 + (3/6) × 3.5 = 2.5 + 1.75 = 4.25.",
      follow: { q: "What if you are allowed two rerolls?", a: "Now rerolling is worth 4.25, so keep only 5 or 6 on the first roll: (5 + 6)/6 + (4/6) × 4.25 = 14/3, about 4.67." },
    },
    {
      id: "apt-qa-hats",
      lesson: "apt-expect",
      level: 3,
      q: "Ten people throw their hats in a pile and each picks one at random. What is the expected number who get their own hat?",
      a: "Use linearity of expectation with indicators. Person i gets their own hat with probability 1/10, so the expected total is 10 × 1/10 = 1. Linearity works even though the events are dependent, which is why you do not need to count permutations. The answer is 1 for any number of people.",
      follow: { q: "What is the probability that nobody gets their own hat?", a: "About 1/e, roughly 0.368, from the derangement formula." },
    },
    {
      id: "apt-qa-coupon",
      lesson: "apt-expect",
      level: 3,
      q: "What is the expected number of die rolls to see all six faces?",
      a: "Break it into waits. The first new face takes 1 roll. After that the next new face shows with probability 5/6, so it takes 6/5 rolls on average, then 6/4, 6/3, 6/2 and 6/1. The total is 6 × (1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7.",
      follow: { q: "Expected number of distinct faces in 6 rolls?", a: "By linearity, each face shows up with probability 1 minus (5/6)^6, so 6 × (1 minus (5/6)^6), about 3.99." },
    },
    {
      id: "apt-qa-series",
      lesson: "apt-logic",
      level: 1,
      q: "Next term: 3, 5, 9, 17, 33, ?",
      a: "The differences are 2, 4, 8, 16, which double each time, so the next difference is 32 and the answer is 65. Another way to see it: each term is double the previous minus 1.",
      follow: { q: "Next term: 2, 6, 12, 20, 30, ?", a: "Differences 4, 6, 8, 10, so 42. These are n(n + 1)." },
    },
    {
      id: "apt-qa-clock",
      lesson: "apt-logic",
      level: 2,
      q: "What is the angle between the clock hands at 3:15?",
      a: "The formula is |30H minus 5.5M|. That is |90 minus 82.5| = 7.5 degrees. It is not zero, because by 3:15 the hour hand has moved a quarter of the way from 3 to 4, which is 7.5 degrees.",
      follow: { q: "How many times do the hands overlap in 12 hours?", a: "11 times, not 12, because the overlap between 11 and 1 is a single one at 12." },
    },
    {
      id: "apt-qa-strategy",
      lesson: "apt-logic",
      level: 1,
      q: "You have 40 questions in 45 minutes. How do you pace it?",
      a: "That is about 67 seconds a question. I do a fast first pass and flag anything that has not cracked in about two minutes, since an easy question and a hard one usually carry the same marks. I use the options to eliminate by size and units, and I come back to flagged ones with the time left. I check the clock every 10 questions rather than after each one.",
      follow: { q: "Should you guess if wrong answers cost a quarter point and there are 4 options?", a: "Yes. A blind guess is worth 1/4 minus 3/4 × 1/4 = 1/16, and eliminating one option raises it to 1/6." },
    },
  ],
  quiz: [
    {
      id: "apt-m-9694",
      lesson: "apt-mental",
      q: "96 × 94 = ?",
      options: ["9024", "9240", "9004", "8924"],
      correct: 0,
      why: "Distances from 100 are minus 4 and minus 6. First part 96 minus 6 = 90, last part 4 × 6 = 24, so 9024. 9004 comes from writing 24 in the wrong place, and 9240 from swapping the parts.",
    },
    {
      id: "apt-m-45sq",
      lesson: "apt-mental",
      q: "45² = ?",
      options: ["1625", "2025", "2045", "2125"],
      correct: 1,
      why: "For a number ending in 5, multiply the leading digit by the next one, 4 × 5 = 20, and append 25 to get 2025. 1625 uses 4 × 4 and 2125 uses 4 × 5 plus 1.",
    },
    {
      id: "apt-m-est",
      lesson: "apt-mental",
      q: "Which is closest to 4872 × 0.198?",
      options: ["974", "1050", "965", "880"],
      correct: 2,
      why: "0.198 is just under 0.2, so 4872/5 = 974.4 overshoots slightly. The true value is 964.7, so 965. Picking 974 forgets which way you rounded.",
    },
    {
      id: "apt-m-pp",
      lesson: "apt-percent",
      q: "A price rises 20% and then falls 20%. The net change is",
      options: ["No change", "4% increase", "2% decrease", "4% decrease"],
      correct: 3,
      why: "Factors multiply: 1.2 × 0.8 = 0.96, a 4% drop. No change comes from adding plus 20 and minus 20, which ignores that the second change is on a bigger base.",
    },
    {
      id: "apt-m-rev",
      lesson: "apt-percent",
      q: "After a 25% increase, a price is 500. The original price was",
      options: ["400", "375", "425", "450"],
      correct: 0,
      why: "The 25% was on the original, so 500 / 1.25 = 400. 375 comes from taking 25% off 500, which uses the wrong base.",
    },
    {
      id: "apt-m-less",
      lesson: "apt-percent",
      q: "A earns 25% more than B. By what percent does B earn less than A?",
      options: ["25%", "20%", "22.5%", "75%"],
      correct: 1,
      why: "If B is 100, A is 125. B is 25 less on a base of 125, which is 20%. Answering 25% uses B as the base again.",
    },
    {
      id: "apt-m-pop",
      lesson: "apt-percent",
      q: "A town of 10000 grows 10% a year. Population after 2 years?",
      options: ["12000", "11000", "12100", "13310"],
      correct: 2,
      why: "Growth compounds, so 10000 × 1.1² = 12100. 12000 adds 1000 each year as if it were simple growth, and 13310 is three years of growth.",
    },
    {
      id: "apt-m-80",
      lesson: "apt-percent",
      q: "A stock goes from 80 to 100. The percent increase is",
      options: ["20%", "80%", "125%", "25%"],
      correct: 3,
      why: "Change over the starting value: 20/80 = 25%. 20% divides by the ending value, which would be the answer for a fall from 100 to 80.",
    },
    {
      id: "apt-m-mark",
      lesson: "apt-profit",
      q: "Goods are marked 40% above cost and sold at 25% off. The result is",
      options: ["5% profit", "15% profit", "5% loss", "10% profit"],
      correct: 0,
      why: "Selling price is 1.4 × 0.75 = 1.05 times cost, a 5% profit. 15% comes from subtracting 25 from 40, but the discount is on the larger marked price.",
    },
    {
      id: "apt-m-two",
      lesson: "apt-profit",
      q: "Two items each sell for 1200, one at 20% profit and one at 20% loss. Overall?",
      options: ["No profit, no loss", "4% loss", "2% loss", "4% profit"],
      correct: 1,
      why: "Costs are 1000 and 1500, total 2500, against revenue 2400. That is a loss of 100, or 4%. The percents do not cancel because the loss is on the larger cost.",
    },
    {
      id: "apt-m-disc",
      lesson: "apt-profit",
      q: "Successive discounts of 20% and 10% equal a single discount of",
      options: ["30%", "32%", "28%", "27%"],
      correct: 2,
      why: "0.8 × 0.9 = 0.72, so 28% off. Adding to 30% ignores that the second discount applies to an already reduced price.",
    },
    {
      id: "apt-m-720",
      lesson: "apt-profit",
      q: "Selling at 720 gives a 10% loss. To gain 15%, sell at",
      options: ["828", "900", "936", "920"],
      correct: 3,
      why: "Cost is 720 / 0.9 = 800, and 800 × 1.15 = 920. 828 applies the 15% to 720, which is the selling price, not the cost.",
    },
    {
      id: "apt-m-900g",
      lesson: "apt-profit",
      q: "A dealer sells at cost price but gives 900 g for every 1 kg. His gain is",
      options: ["11.11%", "10%", "9.09%", "12.5%"],
      correct: 0,
      why: "He gains 100 g on every 900 g he actually gives, and 100/900 = 11.11%. 10% uses the claimed 1000 g as the base.",
    },
    {
      id: "apt-m-abc",
      lesson: "apt-ratio",
      q: "a:b = 2:3 and b:c = 4:5. Then a:b:c is",
      options: ["2:3:5", "8:12:15", "6:9:10", "8:12:20"],
      correct: 1,
      why: "Make b match: 2:3 becomes 8:12 and 4:5 becomes 12:15, so 8:12:15. Writing 2:3:5 just chains the numbers without matching the two values of b.",
    },
    {
      id: "apt-m-part",
      lesson: "apt-ratio",
      q: "A invests 6000 for 12 months, B invests 8000 for 6 months. Of a 25000 profit, A gets",
      options: ["10714", "12500", "15000", "18750"],
      correct: 2,
      why: "Shares follow capital × time: 72000 to 48000, which is 3:2, so A gets 15000. 10714 splits by capital alone (6:8) and ignores time.",
    },
    {
      id: "apt-m-allig",
      lesson: "apt-ratio",
      q: "Rice at 40 per kg and at 55 per kg are mixed to make rice worth 45 per kg. Ratio of cheap to dear?",
      options: ["1:2", "3:2", "2:3", "2:1"],
      correct: 3,
      why: "Alligation: cheap gets 55 minus 45 = 10, dear gets 45 minus 40 = 5, so 2:1. 1:2 swaps the differences. Since 45 is closer to 40, you need more cheap rice.",
    },
    {
      id: "apt-m-milk",
      lesson: "apt-ratio",
      q: "40 L of milk: 4 L is removed and replaced with water, three times. Milk left?",
      options: ["29.16 L", "28 L", "30 L", "27.5 L"],
      correct: 0,
      why: "Each round keeps 0.9 of the milk, so 40 × 0.9³ = 29.16 L. 28 L subtracts 4 L of pure milk each time, but later rounds remove a mix.",
    },
    {
      id: "apt-m-acid",
      lesson: "apt-ratio",
      q: "30 L of 20% acid is mixed with 20 L of 50% acid. The mix is",
      options: ["35% acid", "32% acid", "38% acid", "30% acid"],
      correct: 1,
      why: "Acid is 6 + 10 = 16 L in 50 L, so 32%. 35% is the plain average, and 38% swaps which volume goes with which strength.",
    },
    {
      id: "apt-m-rem",
      lesson: "apt-avg",
      q: "5 numbers average 20. After removing one, the other 4 average 18. The removed number is",
      options: ["2", "18", "28", "38"],
      correct: 2,
      why: "Totals: 100 before, 72 after, so the removed number is 28. Answering 2 confuses the drop in the average with the value removed.",
    },
    {
      id: "apt-m-wavg",
      lesson: "apt-avg",
      q: "30 students average 70 and 20 students average 80. Combined average?",
      options: ["75", "76", "72", "74"],
      correct: 3,
      why: "(2100 + 1600)/50 = 74. 75 is the unweighted mean of 70 and 80, which ignores that the first group is bigger.",
    },
    {
      id: "apt-m-bat",
      lesson: "apt-avg",
      q: "A batter averages 40 after 10 innings. What score in the 11th makes the average 45?",
      options: ["95", "45", "50", "85"],
      correct: 0,
      why: "The total must go from 400 to 45 × 11 = 495, so the score is 95. Answering 50 forgets that the extra 5 has to be spread over all 11 innings.",
    },
    {
      id: "apt-m-avgsp",
      lesson: "apt-tsd",
      q: "You go at 60 km/h and return the same way at 40 km/h. Average speed?",
      options: ["50 km/h", "48 km/h", "45 km/h", "52 km/h"],
      correct: 1,
      why: "For equal distances, 2ab/(a + b) = 4800/100 = 48. 50 is the mean of the speeds, but you spend longer at 40, which drags the average down.",
    },
    {
      id: "apt-m-plat",
      lesson: "apt-tsd",
      q: "A 180 m train at 72 km/h crosses a 220 m platform in",
      options: ["9 s", "11 s", "20 s", "5.6 s"],
      correct: 2,
      why: "72 km/h is 20 m/s and the train covers 180 + 220 = 400 m, so 20 s. 9 s forgets the platform, and 5.6 s divides by 72 without converting units.",
    },
    {
      id: "apt-m-opp",
      lesson: "apt-tsd",
      q: "Trains of 120 m and 80 m at 50 and 40 km/h pass each other going opposite ways. Time taken?",
      options: ["72 s", "2.2 s", "4.8 s", "8 s"],
      correct: 3,
      why: "Relative speed 90 km/h = 25 m/s over 200 m gives 8 s. 72 s is the same direction answer (10 km/h), and 2.2 s divides by 90 without converting.",
    },
    {
      id: "apt-m-stream",
      lesson: "apt-tsd",
      q: "A boat goes 15 km/h downstream and 9 km/h upstream. Speed of the stream?",
      options: ["3 km/h", "6 km/h", "12 km/h", "4.5 km/h"],
      correct: 0,
      why: "Stream speed is (15 minus 9)/2 = 3. 6 km/h forgets to halve, and 12 km/h is the boat speed.",
    },
    {
      id: "apt-m-chase",
      lesson: "apt-tsd",
      q: "A leaves at 40 km/h. B leaves 2 hours later on the same road at 60 km/h. B catches A after riding for",
      options: ["2 hours", "4 hours", "1.6 hours", "6 hours"],
      correct: 1,
      why: "A has an 80 km head start and the gap closes at 60 minus 40 = 20 km/h, so 4 hours. 1.6 hours uses the sum of the speeds, which is for people moving toward each other.",
    },
    {
      id: "apt-m-ab",
      lesson: "apt-work",
      q: "A takes 10 days and B takes 15 days. Together they take",
      options: ["12.5 days", "25 days", "6 days", "5 days"],
      correct: 2,
      why: "Rates add: 1/10 + 1/15 = 1/6, so 6 days. 12.5 is the average of the times and 25 is their sum, and both are slower than A alone, which cannot be right.",
    },
    {
      id: "apt-m-balone",
      lesson: "apt-work",
      q: "A and B together take 12 days. A alone takes 20 days. B alone takes",
      options: ["8 days", "32 days", "7.5 days", "30 days"],
      correct: 3,
      why: "B's rate is 1/12 minus 1/20 = 1/30, so 30 days. 8 comes from subtracting the days, and 7.5 adds the rates instead of subtracting.",
    },
    {
      id: "apt-m-pipes",
      lesson: "apt-work",
      q: "Pipes fill a tank in 6 h and 8 h, and a drain empties it in 12 h. With all three open the tank fills in",
      options: ["4.8 h", "2.67 h", "3.43 h", "2 h"],
      correct: 0,
      why: "Net rate 1/6 + 1/8 minus 1/12 = 5/24, so 4.8 h. 2.67 h treats the drain as filling, and 3.43 h ignores the drain.",
    },
    {
      id: "apt-m-men",
      lesson: "apt-work",
      q: "12 men build a wall in 10 days. Men needed to build it in 8 days?",
      options: ["9.6", "15", "18", "10"],
      correct: 1,
      why: "120 man days over 8 days is 15 men. 9.6 treats it as direct proportion, but fewer days needs more men.",
    },
    {
      id: "apt-m-si",
      lesson: "apt-interest",
      q: "Simple interest on 5000 at 8% a year for 3 years is",
      options: ["1298.56", "6200", "1200", "400"],
      correct: 2,
      why: "5000 × 8 × 3 / 100 = 1200. 1298.56 is the compound interest, and 6200 is the amount, not the interest.",
    },
    {
      id: "apt-m-cisi",
      lesson: "apt-interest",
      q: "The difference between CI and SI on 10000 at 10% for 2 years is",
      options: ["0", "10", "200", "100"],
      correct: 3,
      why: "P × (R/100)² = 10000 × 0.01 = 100, the interest on the first year's interest. 0 assumes they match for 2 years, which is only true for 1 year.",
    },
    {
      id: "apt-m-half",
      lesson: "apt-interest",
      q: "10000 at 10% a year, compounded half yearly, after 1 year is",
      options: ["11025", "11000", "11050", "12100"],
      correct: 0,
      why: "Half the rate, twice the periods: 10000 × 1.05² = 11025. 11000 ignores the compounding, and 12100 compounds 10% twice.",
    },
    {
      id: "apt-m-8x",
      lesson: "apt-interest",
      q: "Money doubles in 5 years at compound interest. It becomes 8 times in",
      options: ["20 years", "15 years", "40 years", "10 years"],
      correct: 1,
      why: "8 = 2³, so three doubling periods of 5 years. 40 years multiplies 8 by 5, treating the growth as linear.",
    },
    {
      id: "apt-m-sirate",
      lesson: "apt-interest",
      q: "Under simple interest a sum doubles in 8 years. The rate is",
      options: ["8%", "25%", "12.5%", "9%"],
      correct: 2,
      why: "Doubling means 100% interest, so R × 8 = 100 and R = 12.5%. 9% is the rule of 72 estimate, which is for compound interest.",
    },
    {
      id: "apt-m-7pow",
      lesson: "apt-number",
      q: "The last digit of 7^2026 is",
      options: ["7", "3", "1", "9"],
      correct: 3,
      why: "The cycle is 7, 9, 3, 1 and 2026 mod 4 = 2, so the second entry, 9. Picking 3 reads the cycle off by one, and 1 assumes the exponent is a multiple of 4.",
    },
    {
      id: "apt-m-2mod7",
      lesson: "apt-number",
      q: "The remainder when 2^100 is divided by 7 is",
      options: ["2", "1", "4", "0"],
      correct: 0,
      why: "2³ = 8 is 1 mod 7, and 100 = 3 × 33 + 1, so 2^100 is 2 mod 7. 1 assumes 100 is a multiple of the cycle length 3.",
    },
    {
      id: "apt-m-tz",
      lesson: "apt-number",
      q: "The number of trailing zeros in 100! is",
      options: ["20", "24", "25", "11"],
      correct: 1,
      why: "floor(100/5) + floor(100/25) = 20 + 4 = 24. 20 forgets that 25, 50, 75 and 100 each contribute an extra 5.",
    },
    {
      id: "apt-m-div",
      lesson: "apt-number",
      q: "How many positive divisors does 360 have?",
      options: ["6", "12", "24", "20"],
      correct: 2,
      why: "360 = 2³ × 3² × 5, so (3 + 1)(2 + 1)(1 + 1) = 24. 6 adds the exponents instead of multiplying the exponents plus one.",
    },
    {
      id: "apt-m-hcf",
      lesson: "apt-number",
      q: "Two numbers have HCF 12 and LCM 360. One is 72. The other is",
      options: ["30", "5", "432", "60"],
      correct: 3,
      why: "HCF × LCM = product, so 12 × 360 / 72 = 60. 5 is 360/72, which forgets the HCF factor.",
    },
    {
      id: "apt-m-11",
      lesson: "apt-number",
      q: "Which number is divisible by 11?",
      options: ["918082", "716253", "500006", "605372"],
      correct: 0,
      why: "Alternating sum of 918082 from the right is (2 + 0 + 1) minus (8 + 8 + 9) = minus 22, a multiple of 11. 500006 has a digit sum of 11, but the plain digit sum is the rule for 3 and 9, not 11.",
    },
    {
      id: "apt-m-miss",
      lesson: "apt-pnc",
      q: "Number of arrangements of the letters of MISSISSIPPI?",
      options: ["69300", "34650", "39916800", "17325"],
      correct: 1,
      why: "11! / (4! 4! 2!) = 34650. 69300 forgets to divide by 2! for the two Ps, and 39916800 is 11! with no repeats removed.",
    },
    {
      id: "apt-m-circ",
      lesson: "apt-pnc",
      q: "In how many ways can 6 people sit around a round table?",
      options: ["720", "60", "120", "360"],
      correct: 2,
      why: "Fix one person to remove rotations, then arrange 5: 5! = 120. 720 counts rotations as different, and 60 also treats mirror images as the same, which is only right for necklaces.",
    },
    {
      id: "apt-m-stars",
      lesson: "apt-pnc",
      q: "Number of non negative integer solutions of x + y + z = 10?",
      options: ["36", "55", "120", "66"],
      correct: 3,
      why: "Stars and bars: C(12, 2) = 66. 36 is the count with every variable at least 1, and 55 is C(11, 2), an off by one.",
    },
    {
      id: "apt-m-comm",
      lesson: "apt-pnc",
      q: "Committees of 4 from 6 men and 4 women with at least one woman?",
      options: ["195", "336", "210", "15"],
      correct: 0,
      why: "C(10, 4) minus C(6, 4) = 210 minus 15 = 195. 336 picks one woman first and then any 3, which counts each multi woman committee several times. 15 is the all men count, the part you subtract.",
    },
    {
      id: "apt-m-row",
      lesson: "apt-pnc",
      q: "5 people in a row, A and B must not sit next to each other. How many arrangements?",
      options: ["48", "72", "96", "24"],
      correct: 1,
      why: "Total 120 minus the 48 where they are together (2 × 4!) gives 72. 48 is the together count, which people sometimes report by mistake.",
    },
    {
      id: "apt-m-grid",
      lesson: "apt-pnc",
      q: "Paths from one corner of a 4 by 3 grid to the opposite corner moving only right or up?",
      options: ["12", "24", "35", "70"],
      correct: 2,
      why: "You make 7 moves, 4 right and 3 up, and choose where the ups go: C(7, 3) = 35. 12 multiplies 4 × 3, and 70 is C(8, 4) for a 4 by 4 grid.",
    },
    {
      id: "apt-m-six4",
      lesson: "apt-prob",
      q: "Probability of at least one six in four rolls of a fair die?",
      options: ["About 0.667", "About 0.482", "About 0.0008", "About 0.518"],
      correct: 3,
      why: "1 minus (5/6)^4 = 671/1296, about 0.518. 0.667 adds 1/6 four times, and 0.482 is the chance of no six.",
    },
    {
      id: "apt-m-suit",
      lesson: "apt-prob",
      q: "Two cards are drawn without replacement. Probability they share a suit?",
      options: ["4/17", "1/4", "1/16", "3/13"],
      correct: 0,
      why: "After the first card, 12 of 51 match its suit, so 12/51 = 4/17. 1/4 assumes replacement, and 1/16 squares 1/4 as if the suit had to be a named one.",
    },
    {
      id: "apt-m-monty",
      lesson: "apt-prob",
      q: "Monty Hall: you pick a door, the host opens a goat door. Probability of winning if you switch?",
      options: ["1/2", "2/3", "1/3", "1"],
      correct: 1,
      why: "Your first pick is right 1/3 of the time and the host never changes that, so switching wins 2/3. 1/2 treats the two closed doors as equally likely after the host acts.",
    },
    {
      id: "apt-m-bayes",
      lesson: "apt-prob",
      q: "1% of people have a disease. The test catches 99% of cases and flags 5% of healthy people. A positive result means the chance of disease is about",
      options: ["99%", "95%", "17%", "50%"],
      correct: 2,
      why: "Out of 10000 people, 99 true positives and 495 false positives, so 99/594 = 1/6, about 17%. 99% confuses P(positive given sick) with P(sick given positive).",
    },
    {
      id: "apt-m-boys",
      lesson: "apt-prob",
      q: "A family has two children, at least one a boy. Probability both are boys?",
      options: ["1/2", "1/4", "2/3", "1/3"],
      correct: 3,
      why: "Of BB, BG and GB, only BB works, so 1/3. 1/2 answers a different question, where a specific child (say the older) is known to be a boy.",
    },
    {
      id: "apt-m-sum7",
      lesson: "apt-prob",
      q: "Two dice are rolled. Probability the sum is 7?",
      options: ["1/6", "1/11", "1/12", "7/36"],
      correct: 0,
      why: "6 of the 36 outcomes sum to 7, so 1/6. 1/11 assumes the 11 possible sums are equally likely, which they are not.",
    },
    {
      id: "apt-m-bday",
      lesson: "apt-prob",
      q: "In a room of 23 people, the chance that at least two share a birthday is about",
      options: ["6%", "51%", "25%", "90%"],
      correct: 1,
      why: "1 minus the product 365/365 × 364/365 × ... × 343/365 is 50.7%. 6% is 23/365, which only looks at one person's birthday instead of all 253 pairs.",
    },
    {
      id: "apt-m-e6",
      lesson: "apt-expect",
      q: "Expected number of rolls of a fair die to get the first 6?",
      options: ["3.5", "3", "6", "5"],
      correct: 2,
      why: "Geometric with p = 1/6, so 1/p = 6. 3.5 is the expected face value, a different quantity.",
    },
    {
      id: "apt-m-hh",
      lesson: "apt-expect",
      q: "Expected number of fair coin flips to get two heads in a row?",
      options: ["4", "8", "3", "6"],
      correct: 3,
      why: "State equations E0 = 1 + 0.5 E1 + 0.5 E0 and E1 = 1 + 0.5 E0 give E0 = 6. 4 is the answer for HT, or the naive 1/(1/4).",
    },
    {
      id: "apt-m-ants",
      lesson: "apt-expect",
      q: "Three ants at the corners of a triangle each walk along a random edge. Probability of a collision?",
      options: ["3/4", "1/4", "1/2", "7/8"],
      correct: 0,
      why: "Only all clockwise or all counterclockwise avoid collision, 2 of 8 cases, so collision is 6/8 = 3/4. 1/4 is the chance of no collision, and 7/8 is the square case.",
    },
    {
      id: "apt-m-hats",
      lesson: "apt-expect",
      q: "10 people pick hats at random. Expected number who get their own hat?",
      options: ["0.1", "1", "0.37", "5"],
      correct: 1,
      why: "By linearity, 10 × 1/10 = 1. 0.37 (about 1/e) is the probability that nobody gets their own hat, a different question.",
    },
    {
      id: "apt-m-reroll",
      lesson: "apt-expect",
      q: "Roll a die and win its face, with one optional reroll that you must keep. Value with optimal play?",
      options: ["3.5", "4", "4.25", "4.5"],
      correct: 2,
      why: "Keep 4, 5 or 6, reroll otherwise: 15/6 + (3/6) × 3.5 = 4.25. 3.5 ignores the option to reroll.",
    },
    {
      id: "apt-m-coupon",
      lesson: "apt-expect",
      q: "Expected number of die rolls to see all six faces?",
      options: ["6", "21", "36", "14.7"],
      correct: 3,
      why: "6 × (1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7. 6 assumes no repeats, and 21 adds 1 through 6.",
    },
    {
      id: "apt-m-ser",
      lesson: "apt-logic",
      q: "Next term: 3, 5, 9, 17, 33, ?",
      options: ["65", "49", "57", "66"],
      correct: 0,
      why: "Differences 2, 4, 8, 16 double each time, so add 32 to get 65. 49 assumes the difference grows by a fixed 16 again.",
    },
    {
      id: "apt-m-clock",
      lesson: "apt-logic",
      q: "Angle between the clock hands at 3:15?",
      options: ["0°", "7.5°", "15°", "22.5°"],
      correct: 1,
      why: "|30 × 3 minus 5.5 × 15| = 7.5. 0° forgets that the hour hand has moved past 3 by a quarter of an hour mark.",
    },
    {
      id: "apt-m-syl",
      lesson: "apt-logic",
      q: "All coders are gamers. Some gamers are chess players. Which follows? I: Some coders are chess players. II: Some chess players are gamers.",
      options: ["Only I", "Both I and II", "Only II", "Neither"],
      correct: 2,
      why: "II just restates the second statement in reverse. I does not follow, because the gamers who play chess may all be non coders.",
    },
    {
      id: "apt-m-seat",
      lesson: "apt-logic",
      q: "P, Q, R, S, T sit in a row. R is in the middle, P is at an end, Q is immediately right of R, T is not next to Q, S is not at an end. Who is at the far left?",
      options: ["P", "S", "Q", "T"],
      correct: 3,
      why: "R is seat 3 and Q seat 4, so T is in 1 or 2. S is not at an end, so S takes 2, T takes 1 and P takes 5. Choosing P comes from placing P first at the left end without checking the other clues.",
    },
    {
      id: "apt-m-pie",
      lesson: "apt-logic",
      q: "A pie chart slice measures 54 degrees. Its share of the total is",
      options: ["15%", "54%", "5.4%", "18%"],
      correct: 0,
      why: "54 / 360 = 0.15. 54% reads the degrees as a percent.",
    },
    {
      id: "apt-m-guess",
      lesson: "apt-logic",
      q: "Right answers give +1, wrong answers cost 1/4, and there are 4 options. After eliminating one option, the expected score of a guess is",
      options: ["0", "1/6", "1/16", "1/3"],
      correct: 1,
      why: "Guessing among 3: 1/3 minus (2/3) × (1/4) = 1/6. 1/16 is the value of a blind guess among all 4, and 1/3 forgets the penalty.",
    },
  ],
};

export default TRACK;
