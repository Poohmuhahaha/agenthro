export const peopleGroups: Array<{ id: string; label: string; roles: string[] }> = [
	{
		id: "manager",
		label: "Manager",
		roles: ["DIRECTOR", "ADVISOR", "MANAGER", "MANAGEMENT", "LEAD"],
	},
	{
		id: "scholarship-researchers",
		label: "Scholarship Researchers",
		roles: ["RESEARCHER", "SCHOLARSHIP RESEARCHER", "RESEARCH SCIENTIST"],
	},
	{
		id: "research-affiliate",
		label: "Research Affiliate",
		roles: ["RESEARCH AFFILIATE", "AFFILIATE"],
	},
];

type PersonLike = { data: { role?: string | null } };

export function groupPeople<T extends PersonLike>(people: T[]) {
	return peopleGroups
		.map((group) => ({
			...group,
			members: people.filter((person) =>
				group.roles.includes((person.data.role ?? "").trim().toUpperCase()),
			),
		}))
		.filter((group) => group.members.length > 0);
}

export function hasVisiblePeople<T extends PersonLike>(people: T[]) {
	return groupPeople(people).length > 0;
}
