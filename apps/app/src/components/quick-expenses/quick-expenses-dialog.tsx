import { LightningIcon } from "@hoalu/icons/phosphor";
import { DialogHeader, DialogHeaderAction, DialogPopup, DialogTitle } from "@hoalu/ui/dialog";
import { Button, type ButtonProps } from "@hoalu/walter/button";

import { quickExpenseDialog } from "#app/atoms/dialogs.ts";
import { QuickExpensesForm } from "#app/components/quick-expenses/quick-expenses-form.tsx";

export function QuickExpensesDialogContent() {
	const setQuickDialog = quickExpenseDialog.set;

	const handleSubmitted = () => {
		setQuickDialog({ state: false });
	};

	return (
		<DialogPopup className="max-h-[92vh] overflow-x-hidden overflow-y-auto sm:max-w-[500px]">
			<DialogHeader>
				<DialogTitle>Create expense</DialogTitle>
				<DialogHeaderAction />
			</DialogHeader>
			<QuickExpensesForm onSubmitted={handleSubmitted} />
		</DialogPopup>
	);
}
