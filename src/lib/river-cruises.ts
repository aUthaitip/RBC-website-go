export const riverCruises = [
  { id: "alangka", name: "Alangka Cruise" },
  { id: "unicorn", name: "Unicorn Cruise" },
  { id: "viva-alangka", name: "Viva Alangka Cruise" },
] as const;

export function cruiseForTitle(title: string) {
  const name = title.trim().replace(/\s+/g, " ").toLowerCase();
  return riverCruises.find((cruise) => cruise.name.toLowerCase() === name);
}
