import { ScanIcon } from "@hoalu/icons/phosphor";
import {
	DialogDescription,
	DialogHeader,
	DialogHeaderAction,
	DialogPopup,
	DialogTitle,
} from "@hoalu/ui/dialog";
import { Button, type ButtonProps } from "@hoalu/walter/button";

import { scanReceiptDialog } from "#app/atoms/dialogs.ts";
import { ReceiptScanner } from "#app/components/receipt/receipt-scanner.tsx";
import { MAX_QUEUE_SIZE } from "#app/helpers/constants.ts";

export function ScanReceiptDialogTrigger(props: ButtonProps) {
	const setScanDialog = scanReceiptDialog.set;

	return (
		<Button size="sm" variant="outline" {...props} onClick={() => setScanDialog({ state: true })}>
			<ScanIcon className="size-3.5 text-yellow-500" />
			Scan receipt
		</Button>
	);
}

export function ScanReceiptDialogContent() {
	return (
		<DialogPopup className="max-h-[92vh] overflow-x-hidden overflow-y-auto sm:max-w-md">
			<DialogHeader>
				<DialogTitle>Scan Receipts</DialogTitle>
				<DialogDescription>
					Upload photos or PDFs of your receipts to automatically extract expense details. Up to{" "}
					{MAX_QUEUE_SIZE} files can be uploaded at once.
				</DialogDescription>
				<DialogHeaderAction />
			</DialogHeader>
			<ReceiptScanner />
		</DialogPopup>
	);
}
