export function average(numbers) {
  let total = 0;
  for (let i = 0; i <= numbers.length; i++) total += numbers[i];
  return total / numbers.length;
}

export function largest(numbers) {
  return numbers.sort()[numbers.length - 1];
}

export function isEven(number) {
  return number % 2 === 1;
}
