import { PaperclipIcon, XIcon } from "@hoalu/icons/phosphor";
import { Button } from "@hoalu/walter/button";
import { type ReactNode, forwardRef, useImperativeHandle } from "react";

import { useFilesUpload } from "#app/components/files/use-files-upload.ts";
import { TransactionSectionLabel } from "#app/components/transactions/transaction-layout.tsx";

export interface ExistingAttachmentFile {
	id: string;
	name: string;
	presignedUrl: string;
}

export interface TransactionAttachmentsRef {
	clearFiles: () => void;
}

interface TransactionAttachmentsProps {
	initialFiles?: File[];
	onFilesChange: (files: File[]) => void;
	existingFiles?: ExistingAttachmentFile[];
	onDeleteExisting?: (fileId: string) => void;
}

export const TransactionAttachments = forwardRef<
	TransactionAttachmentsRef,
	TransactionAttachmentsProps
>(function TransactionAttachments(
	{ initialFiles, onFilesChange, existingFiles, onDeleteExisting },
	ref,
) {
	const {
		data: { files, previewUrls },
		error: errors,
		fileInputRef,
		handleDragOver,
		handleDragLeave,
		handleDrop,
		handleBrowseFiles,
		handleFileChange,
		handleRemove,
		clearErrors,
		clearFiles,
	} = useFilesUpload({
		initialFiles,
		onUpload: onFilesChange,
	});

	useImperativeHandle(ref, () => ({ clearFiles }), [clearFiles]);

	const totalCount = (existingFiles?.length ?? 0) + files.length;
	const isEmpty = totalCount === 0;

	return (
		<div className="flex flex-col gap-3">
			{!isEmpty && (
				<TransactionSectionLabel>Receipt & images · {totalCount}</TransactionSectionLabel>
			)}

			{errors.length > 0 && (
				<div className="border-destructive/20 bg-destructive/10 text-destructive rounded-md border p-3">
					<div className="mb-1 flex items-center justify-between">
						<h3 className="text-sm font-medium">Upload failed</h3>
						<button type="button" onClick={clearErrors}>
							<XIcon className="size-4 text-current" />
						</button>
					</div>
					<ul className="text-destructive space-y-1 text-xs">
						{errors.map((error) => (
							<li key={error}>{error}</li>
						))}
					</ul>
				</div>
			)}

			{totalCount > 0 && (
				<ul className="grid grid-cols-2 gap-3">
					{existingFiles?.map((file) => (
						<AttachmentTile
							key={file.id}
							name={file.name}
							url={file.presignedUrl}
							onRemove={onDeleteExisting ? () => onDeleteExisting(file.id) : undefined}
						/>
					))}
					{files.map((file, index) => (
						<AttachmentTile
							key={`${file.name}-${file.size}-${file.lastModified}`}
							name={file.name}
							url={previewUrls[index]}
							onRemove={() => handleRemove(index)}
						/>
					))}
				</ul>
			)}

			{isEmpty ? (
				<button
					type="button"
					className="border-border text-muted-foreground hover:border-input hover:bg-accent/40 hover:text-foreground focus-visible:ring-ring/40 flex w-full items-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-sm transition-colors outline-none focus-visible:ring-2"
					onDragOver={handleDragOver}
					onDragLeave={handleDragLeave}
					onDrop={handleDrop}
					onClick={handleBrowseFiles}
				>
					<PaperclipIcon className="size-3.5 shrink-0" aria-hidden="true" />
					<span className="truncate">Add receipt or image</span>
					<span className="text-muted-foreground/70 text-2xs ms-auto shrink-0 uppercase">
						JPG · PNG
					</span>
				</button>
			) : (
				<button
					type="button"
					className="border-input hover:border-ring hover:ring-ring/20 focus-visible:ring-ring/40 text-muted-foreground hover:text-foreground relative flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2.5 text-sm transition-colors outline-none focus-visible:ring-2"
					onDragOver={handleDragOver}
					onDragLeave={handleDragLeave}
					onDrop={handleDrop}
					onClick={handleBrowseFiles}
				>
					<PaperclipIcon className="size-3.5" aria-hidden="true" />
					Add more
				</button>
			)}
			<input
				type="file"
				ref={fileInputRef}
				className="hidden"
				multiple
				accept="image/*"
				onChange={handleFileChange}
			/>
		</div>
	);
});

function AttachmentTile(props: { name: string; url: string; onRemove?: () => void }) {
	let content: ReactNode = (
		<>
			<div className="relative aspect-square w-full overflow-hidden rounded-t-lg">
				<img src={props.url} alt={props.name} className="size-full object-cover" />
			</div>
			<div className="flex items-center justify-between gap-1 px-2 py-1.5">
				<span className="truncate text-xs">{props.name}</span>
				{props.onRemove && (
					<Button
						type="button"
						size="icon"
						variant="ghost"
						className="text-destructive size-5 shrink-0"
						onClick={(e) => {
							e.stopPropagation();
							props.onRemove?.();
						}}
					>
						<XIcon className="size-3" />
					</Button>
				)}
			</div>
		</>
	);

	return (
		<li className="bg-muted/50 relative overflow-hidden rounded-lg border">
			{props.url ? (
				<a
					href={props.url}
					target="_blank"
					rel="noreferrer"
					className="block"
					onClick={(e) => e.stopPropagation()}
				>
					{content}
				</a>
			) : (
				content
			)}
		</li>
	);
}
