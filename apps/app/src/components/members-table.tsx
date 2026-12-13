import { DotsThreeIcon } from "@hoalu/icons/phosphor";
import { Badge } from "@hoalu/ui/badge";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@hoalu/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@hoalu/ui/dropdown-menu";
import { Button } from "@hoalu/walter/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { createColumnHelper, type Row } from "@tanstack/react-table";
import { useState } from "react";

import { DataTable } from "#app/components/data-table/index.tsx";
import { UserAvatar } from "#app/components/user-avatar.tsx";
import { useAuth } from "#app/hooks/use-auth.ts";
import { authClient } from "#app/lib/auth-client.ts";
import { useRemoveMember } from "#app/services/mutations.ts";
import { getActiveMemberOptions } from "#app/services/query-options.ts";

import type { DataTableFeatures } from "#app/lib/table-features.ts";

type MemberSchema = {
	id: string;
	name: string;
	email: string;
	image: string | null | undefined;
	role: string;
};

const columnHelper = createColumnHelper<DataTableFeatures, MemberSchema>();

const columns = [
	columnHelper.display({
		id: "name",
		header: "Name",
		cell: (info) => <NameCell row={info.row} />,
		meta: {
			headerClassName: "w-(--name-size) min-w-(--name-size) max-w-(--name-size)",
			cellClassName: "w-(--name-size) min-w-(--name-size) max-w-(--name-size)",
		},
	}),
	columnHelper.accessor("email", {
		header: "Email",
		cell: (info) => info.getValue(),
	}),
	columnHelper.accessor("role", {
		header: "Role",
		cell: (info) => {
			const value = info.getValue();
			return (
				<Badge
					variant={value === "owner" ? "default" : "outline"}
					className="pointer-events-none gap-1.5 p-2 capitalize select-none"
				>
					{value === "owner" && "🔐 "}
					{value}
				</Badge>
			);
		},
	}),
	columnHelper.display({
		id: "actions",
		header: () => <span className="sr-only">Actions</span>,
		cell: (info) => <RowActions row={info.row} />,
		meta: {
			headerClassName: "w-(--action-size) min-w-(--action-size) max-w-(--action-size)",
			cellClassName: "w-(--action-size) min-w-(--action-size) max-w-(--action-size)",
		},
	}),
];

export function MembersTable({ data }: { data: MemberSchema[] }) {
	return <DataTable data={data} columns={columns} />;
}

const routeApi = getRouteApi("/_dashboard/$slug");

function RowActions({ row }: { row: Row<DataTableFeatures, MemberSchema> }) {
	const [open, setOpen] = useState(false);
	const navigate = routeApi.useNavigate();
	const { slug } = routeApi.useParams();
	const { data: member } = useSuspenseQuery(getActiveMemberOptions(slug));
	const canDelete = authClient.workspace.checkRolePermission({
		// @ts-expect-error: [todo] fix role type
		role: member.role,
		permission: {
			member: ["delete"],
		},
	});
	const isLeaving = member.userId === row.original.id;
	const mutation = useRemoveMember();

	const onDelete = async () => {
		await mutation.mutateAsync({ id: row.original.id });
		setOpen(false);
		if (isLeaving) {
			navigate({ to: "/" });
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DropdownMenu>
				<DropdownMenuTrigger render={<Button variant="ghost" className="h-8 w-8 p-0" />}>
					<span className="sr-only">Open menu</span>
					<DotsThreeIcon className="size-4" />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					{isLeaving && (
						<DialogTrigger
							render={
								<DropdownMenuItem>
									<span className="text-destructive">Leave</span>
								</DropdownMenuItem>
							}
						/>
					)}
					{!isLeaving && canDelete && (
						<DialogTrigger
							render={
								<DropdownMenuItem>
									<span className="text-destructive">Remove</span>
								</DropdownMenuItem>
							}
						/>
					)}
				</DropdownMenuContent>
			</DropdownMenu>

			<DialogContent className="sm:max-w-[480px]">
				<DialogHeader>
					<DialogTitle>
						{isLeaving ? "Leave this workspace?" : `Remove ${row.original.name}?`}
					</DialogTitle>
					<DialogDescription>
						{isLeaving
							? "You won't be able to access this workspace."
							: "They won't be able to access this workspace."}
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose render={<Button type="button" variant="outline" />}>No</DialogClose>
					<Button variant="destructive" onClick={onDelete}>
						Yes
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function NameCell({ row }: { row: Row<DataTableFeatures, MemberSchema> }) {
	const { user } = useAuth();

	return (
		<div className="flex items-center gap-2">
			<UserAvatar name={row.original.name} image={row.original.image} />
			<p>{row.original.name}</p>
			{row.original.id === user?.id && <Badge variant="outline">You</Badge>}
		</div>
	);
}
