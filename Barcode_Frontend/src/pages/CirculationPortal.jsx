import React, { useState, useRef, useEffect } from 'react';
import { Barcode, CreditCard, User, BookOpen, ArrowDownLeft } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import {
  Step,
  Done,
  ScanField,
  Sample,
  Notice,
  Record,
  BorrowerPicker,
  Slip,
  PrimaryButton,
  SecondaryButton,
  formatDate
} from '../components/desk';
import { circulationService } from '../services/circulationService';

const LENDING_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const typeLabel = (t) => (t === 'External User' || t === 'External' ? 'External member' : t || 'Member');

const daysLate = (due) => {
  if (!due) return 0;
  const diff = Math.floor((Date.now() - new Date(due).getTime()) / DAY_MS);
  return diff > 0 ? diff : 0;
};

export default function CirculationPortal({ staff }) {
  // -------------------------------------------------------------
  // PRIMARY OPERATION MODE: 'borrow' | 'return'
  // -------------------------------------------------------------
  const [operationMode, setOperationMode] = useState('borrow');

  // -------------------------------------------------------------
  // BORROW WORKFLOW STATE
  // -------------------------------------------------------------
  const [borrowBookInput, setBorrowBookInput] = useState('');
  const [borrowBookLoading, setBorrowBookLoading] = useState(false);
  const [borrowBookDetails, setBorrowBookDetails] = useState(null);
  const [borrowBookError, setBorrowBookError] = useState('');

  const [borrowerType, setBorrowerType] = useState(null); // 'student' | 'external'
  const [borrowRfidInput, setBorrowRfidInput] = useState('');
  const [borrowExternalIdInput, setBorrowExternalIdInput] = useState('');
  const [borrowerLoading, setBorrowerLoading] = useState(false);
  const [borrowerDetails, setBorrowerDetails] = useState(null);
  const [borrowerError, setBorrowerError] = useState('');

  const [borrowConfirmLoading, setBorrowConfirmLoading] = useState(false);
  const [borrowSuccess, setBorrowSuccess] = useState(null);
  const [borrowConfirmError, setBorrowConfirmError] = useState('');

  // -------------------------------------------------------------
  // RETURN WORKFLOW STATE
  // -------------------------------------------------------------
  const [returnBookInput, setReturnBookInput] = useState('');
  const [returnBookLoading, setReturnBookLoading] = useState(false);
  const [returnBookDetails, setReturnBookDetails] = useState(null);
  const [returnBookError, setReturnBookError] = useState('');
  const [activeBorrowingRecord, setActiveBorrowingRecord] = useState(null);

  const [returnBorrowerType, setReturnBorrowerType] = useState(null); // 'student' | 'external'
  const [returnRfidInput, setReturnRfidInput] = useState('');
  const [returnExternalIdInput, setReturnExternalIdInput] = useState('');
  const [returnVerifyLoading, setReturnVerifyLoading] = useState(false);
  const [returnVerifiedBorrower, setReturnVerifiedBorrower] = useState(null);
  const [returnVerifyError, setReturnVerifyError] = useState('');

  const [returnConfirmLoading, setReturnConfirmLoading] = useState(false);
  const [returnSuccess, setReturnSuccess] = useState(null);
  const [returnConfirmError, setReturnConfirmError] = useState('');

  // Input references
  const borrowBookInputRef = useRef(null);
  const borrowRfidInputRef = useRef(null);
  const borrowExternalIdInputRef = useRef(null);

  const returnBookInputRef = useRef(null);
  const returnRfidInputRef = useRef(null);
  const returnExternalIdInputRef = useRef(null);

  // Auto focus input when mode changes
  useEffect(() => {
    if (operationMode === 'borrow') {
      setTimeout(() => borrowBookInputRef.current?.focus(), 100);
    } else {
      setTimeout(() => returnBookInputRef.current?.focus(), 100);
    }
  }, [operationMode]);

  // Mode Switcher handler
  const handleSwitchMode = (mode) => {
    if (operationMode === mode) return;
    setOperationMode(mode);
    setBorrowSuccess(null);
    setReturnSuccess(null);
    setBorrowBookError('');
    setReturnBookError('');
    setBorrowerError('');
    setReturnVerifyError('');
  };

  // =============================================================
  // BORROW WORKFLOW HANDLERS
  // =============================================================

  const handleBorrowScanBook = async (e) => {
    if (e) e.preventDefault();
    const idToSearch = borrowBookInput.trim().toUpperCase();
    if (!idToSearch) {
      setBorrowBookError('Please enter or scan a valid Book ID.');
      return;
    }

    setBorrowBookLoading(true);
    setBorrowBookError('');
    setBorrowBookDetails(null);
    setBorrowerType(null);
    setBorrowerDetails(null);
    setBorrowerError('');
    setBorrowSuccess(null);

    try {
      const book = await circulationService.getBookByBarcode(idToSearch);
      setBorrowBookDetails(book);

      if (book.availability_status !== 'Available') {
        setBorrowBookError(
          `Book "${book.title}" (${book.book_id}) is currently ${book.availability_status}. It cannot be borrowed until returned.`
        );
      }
    } catch (err) {
      console.error('Error querying book:', err);
      setBorrowBookError(err.message || 'Book ID not found in library database.');
    } finally {
      setBorrowBookLoading(false);
    }
  };

  const handleSelectBorrowerType = (type) => {
    setBorrowerType(type);
    setBorrowerDetails(null);
    setBorrowerError('');
    setBorrowRfidInput('');
    setBorrowExternalIdInput('');

    setTimeout(() => {
      if (type === 'student') {
        borrowRfidInputRef.current?.focus();
      } else if (type === 'external') {
        borrowExternalIdInputRef.current?.focus();
      }
    }, 100);
  };

  const handleBorrowScanStudentRfid = async (e) => {
    if (e) e.preventDefault();
    const rfidToSearch = borrowRfidInput.trim();
    if (!rfidToSearch) {
      setBorrowerError('Please enter or scan the Student RFID UID.');
      return;
    }

    setBorrowerLoading(true);
    setBorrowerError('');
    setBorrowerDetails(null);

    try {
      const student = await circulationService.getStudentByRfid(rfidToSearch);
      setBorrowerDetails({ ...student, normalizedType: 'Student' });
    } catch (err) {
      console.error('Error querying student RFID:', err);
      setBorrowerError(err.message || 'Student RFID verification failed.');
    } finally {
      setBorrowerLoading(false);
    }
  };

  const handleBorrowScanExternalUser = async (e) => {
    if (e) e.preventDefault();
    const idToSearch = borrowExternalIdInput.trim().toUpperCase();
    if (!idToSearch) {
      setBorrowerError('Please enter an External User ID.');
      return;
    }

    setBorrowerLoading(true);
    setBorrowerError('');
    setBorrowerDetails(null);

    try {
      const user = await circulationService.getExternalUserById(idToSearch);
      setBorrowerDetails({ ...user, normalizedType: 'External User' });
    } catch (err) {
      console.error('Error querying external user:', err);
      setBorrowerError(err.message || 'External user verification failed.');
    } finally {
      setBorrowerLoading(false);
    }
  };

  const handleConfirmBorrowing = async () => {
    if (!borrowBookDetails || borrowBookDetails.availability_status !== 'Available') {
      setBorrowConfirmError('Scan an available book first.');
      return;
    }
    if (!borrowerDetails || borrowerDetails.account_status !== 'Active') {
      setBorrowConfirmError('Identify a borrower with an active account first.');
      return;
    }

    setBorrowConfirmError('');
    setBorrowConfirmLoading(true);
    try {
      const result = await circulationService.confirmBorrowing({
        bookId: borrowBookDetails.book_id,
        memberId: borrowerDetails.member_id,
        adminId: staff?.admin_id ?? 1,
        lendingDays: 14
      });

      setBorrowSuccess({
        transaction_id: result.transaction_id,
        book_id: borrowBookDetails.book_id,
        book_title: borrowBookDetails.title,
        author: borrowBookDetails.author,
        borrower_id: borrowerDetails.member_id,
        borrower_name: borrowerDetails.full_name,
        borrower_type: borrowerDetails.normalizedType || borrowerDetails.member_type,
        due_date: result.due_date
      });

      setBorrowBookInput('');
      setBorrowRfidInput('');
      setBorrowExternalIdInput('');
      setBorrowBookDetails(null);
      setBorrowerType(null);
      setBorrowerDetails(null);
    } catch (err) {
      console.error('Borrowing transaction failed:', err);
      setBorrowConfirmError(`The book was not issued: ${err.message}`);
    } finally {
      setBorrowConfirmLoading(false);
    }
  };

  const handleResetBorrow = () => {
    setBorrowBookInput('');
    setBorrowRfidInput('');
    setBorrowExternalIdInput('');
    setBorrowBookDetails(null);
    setBorrowerType(null);
    setBorrowerDetails(null);
    setBorrowBookError('');
    setBorrowerError('');
    setBorrowSuccess(null);
    setTimeout(() => borrowBookInputRef.current?.focus(), 50);
  };

  // =============================================================
  // RETURN WORKFLOW HANDLERS
  // =============================================================

  const handleReturnScanBook = async (e) => {
    if (e) e.preventDefault();
    const idToSearch = returnBookInput.trim().toUpperCase();
    if (!idToSearch) {
      setReturnBookError('Please enter or scan a valid Book ID.');
      return;
    }

    setReturnBookLoading(true);
    setReturnBookError('');
    setReturnBookDetails(null);
    setActiveBorrowingRecord(null);
    setReturnBorrowerType(null);
    setReturnVerifiedBorrower(null);
    setReturnVerifyError('');
    setReturnSuccess(null);

    try {
      // 1. Search BOOK_COPIES and BOOKS
      const book = await circulationService.getBookByBarcode(idToSearch);
      setReturnBookDetails(book);

      // STEP 2 VALIDATION: Check availability_status
      if (book.availability_status === 'Available') {
        setReturnBookError('This book has not been issued and cannot be returned.');
        return;
      }

      // STEP 3: Retrieve Currently Active Borrower from BORROWING_RECORDS
      const activeTx = await circulationService.getActiveBorrowingForBook(idToSearch);
      setActiveBorrowingRecord(activeTx);
    } catch (err) {
      console.error('Error fetching book for return:', err);
      setReturnBookError(err.message || 'Book verification failed.');
    } finally {
      setReturnBookLoading(false);
    }
  };

  const handleSelectReturnBorrowerType = (type) => {
    setReturnBorrowerType(type);
    setReturnVerifiedBorrower(null);
    setReturnVerifyError('');
    setReturnRfidInput('');
    setReturnExternalIdInput('');

    setTimeout(() => {
      if (type === 'student') {
        returnRfidInputRef.current?.focus();
      } else if (type === 'external') {
        returnExternalIdInputRef.current?.focus();
      }
    }, 100);
  };

  // STEP 5A: Verify Returning Student RFID with Active Borrower
  const handleVerifyReturnStudent = async (e) => {
    if (e) e.preventDefault();
    const rfidToSearch = returnRfidInput.trim();
    if (!rfidToSearch) {
      setReturnVerifyError('Please enter or scan the Student RFID UID.');
      return;
    }

    setReturnVerifyLoading(true);
    setReturnVerifyError('');
    setReturnVerifiedBorrower(null);

    try {
      const verifiedStudent = await circulationService.verifyReturnStudent({
        rawRfidUid: rfidToSearch,
        expectedMemberId: activeBorrowingRecord.member_id,
        expectedBorrowerName: activeBorrowingRecord.full_name
      });

      setReturnVerifiedBorrower({
        ...verifiedStudent,
        normalizedType: 'Student'
      });
    } catch (err) {
      console.error('Student return verification error:', err);
      setReturnVerifyError(err.message || 'Student verification failed.');
    } finally {
      setReturnVerifyLoading(false);
    }
  };

  // STEP 5B: Verify Returning External User with Active Borrower
  const handleVerifyReturnExternalUser = async (e) => {
    if (e) e.preventDefault();
    const idToSearch = returnExternalIdInput.trim().toUpperCase();
    if (!idToSearch) {
      setReturnVerifyError('Please enter the External User ID.');
      return;
    }

    setReturnVerifyLoading(true);
    setReturnVerifyError('');
    setReturnVerifiedBorrower(null);

    try {
      const verifiedUser = await circulationService.verifyReturnExternalUser({
        rawMemberId: idToSearch,
        expectedMemberId: activeBorrowingRecord.member_id,
        expectedBorrowerName: activeBorrowingRecord.full_name
      });

      setReturnVerifiedBorrower({
        ...verifiedUser,
        normalizedType: 'External User'
      });
    } catch (err) {
      console.error('External user return verification error:', err);
      setReturnVerifyError(err.message || 'External user verification failed.');
    } finally {
      setReturnVerifyLoading(false);
    }
  };

  // STEP 6: Confirm Return Transaction
  const handleConfirmReturn = async () => {
    if (!returnBookDetails || !activeBorrowingRecord || !returnVerifiedBorrower) {
      setReturnConfirmError('Scan the book and verify the borrower first.');
      return;
    }

    setReturnConfirmError('');
    setReturnConfirmLoading(true);
    try {
      const result = await circulationService.confirmReturn({
        bookId: returnBookDetails.book_id,
        transactionId: activeBorrowingRecord.transaction_id
      });

      setReturnSuccess({
        transaction_id: result.transaction_id,
        book_id: returnBookDetails.book_id,
        book_name: returnBookDetails.title,
        borrower_name: returnVerifiedBorrower.full_name,
        borrower_id: returnVerifiedBorrower.member_id,
        return_date: result.return_date,
        transaction_status: 'Returned'
      });

      // Clear return inputs
      setReturnBookInput('');
      setReturnRfidInput('');
      setReturnExternalIdInput('');
      setReturnBookDetails(null);
      setActiveBorrowingRecord(null);
      setReturnBorrowerType(null);
      setReturnVerifiedBorrower(null);
    } catch (err) {
      console.error('Return confirmation failed:', err);
      setReturnConfirmError(`The return was not recorded: ${err.message}`);
    } finally {
      setReturnConfirmLoading(false);
    }
  };

  const handleResetReturn = () => {
    setReturnBookInput('');
    setReturnRfidInput('');
    setReturnExternalIdInput('');
    setReturnBookDetails(null);
    setActiveBorrowingRecord(null);
    setReturnBorrowerType(null);
    setReturnVerifiedBorrower(null);
    setReturnBookError('');
    setReturnVerifyError('');
    setReturnSuccess(null);
    setTimeout(() => returnBookInputRef.current?.focus(), 50);
  };


  // Clear stale confirmation errors whenever the desk is reset or switched
  const resetBorrow = () => {
    setBorrowConfirmError('');
    handleResetBorrow();
  };
  const resetReturn = () => {
    setReturnConfirmError('');
    handleResetReturn();
  };
  const switchMode = (mode) => {
    setBorrowConfirmError('');
    setReturnConfirmError('');
    handleSwitchMode(mode);
  };

  const isBorrowBookAvailable = borrowBookDetails && borrowBookDetails.availability_status === 'Available';
  const isBorrowerVerified = borrowerDetails && borrowerDetails.account_status === 'Active';
  const isReturnBookIssued = returnBookDetails && returnBookDetails.availability_status === 'Issued';
  const isReturnVerified = activeBorrowingRecord && returnVerifiedBorrower;

  const isBorrow = operationMode === 'borrow';
  const duePreview = new Date(Date.now() + LENDING_DAYS * DAY_MS);
  const late = activeBorrowingRecord ? daysLate(activeBorrowingRecord.due_date) : 0;

  /* ------------------------------ Tabs ------------------------------ */
  const tabs = [
    { id: 'borrow', label: 'Borrow', icon: BookOpen, active: 'border-indigo text-ink' },
    { id: 'return', label: 'Return', icon: ArrowDownLeft, active: 'border-leaf text-ink' }
  ];

  /* ------------------------------ Borrow ---------------------------- */
  const borrowWorkflow = (
    <div>
      {borrowSuccess && (
        <p role="status" className="mb-8 border-l-2 border-leaf pl-4 text-sm text-body">
          Issued <em className="font-serif text-base">{borrowSuccess.book_title}</em> to {borrowSuccess.borrower_name}.
          Due back {formatDate(borrowSuccess.due_date)}. Ready for the next book.
        </p>
      )}

      <Step
        n={1}
        title="Scan the book"
        done={isBorrowBookAvailable}
        aside={isBorrowBookAvailable && <Done>Available</Done>}
      >
        <ScanField
          id="borrow-book"
          label="Book ID"
          icon={Barcode}
          inputRef={borrowBookInputRef}
          value={borrowBookInput}
          onChange={(e) => setBorrowBookInput(e.target.value)}
          onSubmit={handleBorrowScanBook}
          placeholder="Scan the barcode on the back cover"
          loading={borrowBookLoading}
          hint={
            <>
              Sample copy: <Sample onClick={() => setBorrowBookInput('LIB-BK-0001')}>LIB-BK-0001</Sample>
            </>
          }
        />

        {borrowBookError && (
          <Notice
            kind={borrowBookDetails ? 'warn' : 'error'}
            title={borrowBookDetails ? 'This copy can’t be lent right now' : 'Couldn’t look up this book'}
          >
            {borrowBookError}
          </Notice>
        )}

        {borrowBookDetails && (
          <Record
            serifTitle
            title={borrowBookDetails.title}
            subtitle={`by ${borrowBookDetails.author}`}
            badge={<StatusBadge status={borrowBookDetails.availability_status} />}
            facts={[
              ['Book ID', borrowBookDetails.book_id, true],
              ['Category', borrowBookDetails.category],
              ['ISBN', borrowBookDetails.isbn, true],
              ['Publisher', borrowBookDetails.publisher]
            ]}
          />
        )}
      </Step>

      <Step
        n={2}
        title="Identify the borrower"
        description={!isBorrowBookAvailable ? 'Available once an available copy is scanned.' : undefined}
        done={isBorrowerVerified}
        aside={isBorrowerVerified && <Done>Verified</Done>}
      >
        {isBorrowBookAvailable && (
          <>
            <BorrowerPicker value={borrowerType} onChange={handleSelectBorrowerType} />

            {borrowerType === 'student' && (
              <ScanField
                id="borrow-rfid"
                label="Student RFID"
                icon={CreditCard}
                inputRef={borrowRfidInputRef}
                value={borrowRfidInput}
                onChange={(e) => setBorrowRfidInput(e.target.value)}
                onSubmit={handleBorrowScanStudentRfid}
                placeholder="Tap the student ID card on the reader"
                loading={borrowerLoading}
                hint={
                  <>
                    Sample cards: <Sample onClick={() => setBorrowRfidInput('RFID-9847291')}>RFID-9847291</Sample> Rahul Kumar,{' '}
                    <Sample onClick={() => setBorrowRfidInput('RFID-8273641')}>RFID-8273641</Sample> Priya Sharma
                  </>
                }
              />
            )}

            {borrowerType === 'external' && (
              <ScanField
                id="borrow-member"
                label="Member ID"
                icon={User}
                inputRef={borrowExternalIdInputRef}
                value={borrowExternalIdInput}
                onChange={(e) => setBorrowExternalIdInput(e.target.value)}
                onSubmit={handleBorrowScanExternalUser}
                placeholder="Type the ID from the membership card"
                loading={borrowerLoading}
                hint={
                  <>
                    Sample member: <Sample onClick={() => setBorrowExternalIdInput('USR001')}>USR001</Sample>
                  </>
                }
              />
            )}

            {borrowerError && <Notice title="Borrower not verified">{borrowerError}</Notice>}

            {borrowerDetails && borrowerDetails.account_status !== 'Active' && (
              <Notice kind="warn" title="This account can’t borrow">
                {borrowerDetails.full_name}’s account is {borrowerDetails.account_status?.toLowerCase()}. Ask them to
                visit the library office.
              </Notice>
            )}

            {borrowerDetails && (
              <Record
                title={borrowerDetails.full_name}
                subtitle={borrowerDetails.email}
                badge={<StatusBadge status={borrowerDetails.account_status} />}
                facts={
                  borrowerDetails.normalizedType === 'Student'
                    ? [
                        ['Student ID', borrowerDetails.member_id, true],
                        ['RFID', borrowerDetails.rfid_uid, true],
                        ['Department', borrowerDetails.department],
                        ['Type', 'Student']
                      ]
                    : [
                        ['Member ID', borrowerDetails.member_id, true],
                        ['Type', borrowerDetails.member_type],
                        ['Phone', borrowerDetails.phone_number, true],
                        ['Email', borrowerDetails.email]
                      ]
                }
              />
            )}
          </>
        )}
      </Step>

      <Step
        n={3}
        title="Issue the book"
        last
        done={!!borrowSuccess}
        description={
          isBorrowBookAvailable && isBorrowerVerified
            ? 'Check the slip, then issue. The copy is marked as issued straight away.'
            : 'The slip fills in as you go. Issue once both the book and borrower check out.'
        }
      />
    </div>
  );

  const borrowSlip = borrowSuccess ? (
    <Slip
      kind="borrow"
      number={borrowSuccess.transaction_id}
      book={{ title: borrowSuccess.book_title, author: borrowSuccess.author, id: borrowSuccess.book_id }}
      borrower={{ name: borrowSuccess.borrower_name, type: typeLabel(borrowSuccess.borrower_type), id: borrowSuccess.borrower_id }}
      dates={[
        ['Issued', formatDate(new Date())],
        ['Due back', formatDate(borrowSuccess.due_date), true]
      ]}
      stamp={{ label: 'Issued', detail: `Due ${formatDate(borrowSuccess.due_date)}` }}
      action={<SecondaryButton onClick={resetBorrow}>Start the next loan</SecondaryButton>}
    />
  ) : (
    <Slip
      kind="borrow"
      book={
        borrowBookDetails && {
          title: borrowBookDetails.title,
          author: borrowBookDetails.author,
          id: borrowBookDetails.book_id
        }
      }
      borrower={
        borrowerDetails && {
          name: borrowerDetails.full_name,
          type: typeLabel(borrowerDetails.normalizedType || borrowerDetails.member_type),
          id: borrowerDetails.member_id
        }
      }
      dates={[
        ['Issued', isBorrowBookAvailable ? formatDate(new Date()) : null],
        ['Due back', isBorrowBookAvailable ? formatDate(duePreview) : null, true]
      ]}
      action={
        <div className="space-y-3">
          {borrowConfirmError && <Notice>{borrowConfirmError}</Notice>}
          <PrimaryButton
            accent="indigo"
            onClick={handleConfirmBorrowing}
            disabled={!(isBorrowBookAvailable && isBorrowerVerified)}
            loading={borrowConfirmLoading}
          >
            {borrowConfirmLoading ? 'Issuing…' : 'Issue book'}
          </PrimaryButton>
        </div>
      }
      footnote={`Loans run for ${LENDING_DAYS} days.`}
    />
  );

  /* ------------------------------ Return ---------------------------- */
  const returnWorkflow = (
    <div>
      {returnSuccess && (
        <p role="status" className="mb-8 border-l-2 border-leaf pl-4 text-sm text-body">
          Checked in <em className="font-serif text-base">{returnSuccess.book_name}</em> from {returnSuccess.borrower_name}.
          The copy is back on the shelf.
        </p>
      )}

      <Step
        n={1}
        title="Scan the returned book"
        accent="leaf"
        done={!!(isReturnBookIssued && activeBorrowingRecord)}
        aside={isReturnBookIssued && activeBorrowingRecord && <Done>Loan found</Done>}
      >
        <ScanField
          id="return-book"
          label="Book ID"
          icon={Barcode}
          accent="leaf"
          inputRef={returnBookInputRef}
          value={returnBookInput}
          onChange={(e) => setReturnBookInput(e.target.value)}
          onSubmit={handleReturnScanBook}
          placeholder="Scan the barcode on the back cover"
          loading={returnBookLoading}
          hint={
            <>
              Sample copy: <Sample onClick={() => setReturnBookInput('LIB-BK-0001')}>LIB-BK-0001</Sample>
            </>
          }
        />

        {returnBookError && (
          <Notice
            kind={returnBookDetails ? 'warn' : 'error'}
            title={returnBookDetails ? 'Nothing to check in' : 'Couldn’t look up this book'}
          >
            {returnBookError}
          </Notice>
        )}

        {returnBookDetails && (
          <Record
            serifTitle
            title={returnBookDetails.title}
            subtitle={`by ${returnBookDetails.author}`}
            badge={<StatusBadge status={returnBookDetails.availability_status} />}
            facts={[
              ['Book ID', returnBookDetails.book_id, true],
              ['Category', returnBookDetails.category],
              ['ISBN', returnBookDetails.isbn, true],
              ['Publisher', returnBookDetails.publisher]
            ]}
          />
        )}
      </Step>

      <Step
        n={2}
        title="Confirm who is returning it"
        accent="leaf"
        description={!(isReturnBookIssued && activeBorrowingRecord) ? 'Available once a book on loan is scanned.' : undefined}
        done={!!isReturnVerified}
        aside={isReturnVerified && <Done>Identity matched</Done>}
      >
        {isReturnBookIssued && activeBorrowingRecord && (
          <>
            <Record
              kicker="Currently on loan to"
              title={activeBorrowingRecord.full_name}
              subtitle={`${typeLabel(activeBorrowingRecord.member_type)}, ${activeBorrowingRecord.member_id}`}
              badge={<StatusBadge status={late ? 'Overdue' : 'Issued'} />}
              facts={[
                ['Loan no.', `#${activeBorrowingRecord.transaction_id}`, true],
                ['Issued', formatDate(activeBorrowingRecord.issue_date)],
                ['Due back', formatDate(activeBorrowingRecord.due_date)],
                ['Late by', late ? `${late} day${late > 1 ? 's' : ''}` : 'On time']
              ]}
            />

            <BorrowerPicker value={returnBorrowerType} onChange={handleSelectReturnBorrowerType} />

            {returnBorrowerType === 'student' && (
              <ScanField
                id="return-rfid"
                label="Student RFID"
                icon={CreditCard}
                accent="leaf"
                inputRef={returnRfidInputRef}
                value={returnRfidInput}
                onChange={(e) => setReturnRfidInput(e.target.value)}
                onSubmit={handleVerifyReturnStudent}
                placeholder="Tap the student ID card on the reader"
                loading={returnVerifyLoading}
                loadingLabel="Verifying…"
                submitLabel="Verify"
                hint={`The card must belong to ${activeBorrowingRecord.full_name} (${activeBorrowingRecord.member_id}).`}
              />
            )}

            {returnBorrowerType === 'external' && (
              <ScanField
                id="return-member"
                label="Member ID"
                icon={User}
                accent="leaf"
                inputRef={returnExternalIdInputRef}
                value={returnExternalIdInput}
                onChange={(e) => setReturnExternalIdInput(e.target.value)}
                onSubmit={handleVerifyReturnExternalUser}
                placeholder="Type the ID from the membership card"
                loading={returnVerifyLoading}
                loadingLabel="Verifying…"
                submitLabel="Verify"
                hint={`Expecting ${activeBorrowingRecord.full_name} (${activeBorrowingRecord.member_id}).`}
              />
            )}

            {returnVerifyError && <Notice title="Identity doesn’t match">{returnVerifyError}</Notice>}

            {returnVerifiedBorrower && (
              <Record
                kicker="Identity matched"
                title={returnVerifiedBorrower.full_name}
                badge={<StatusBadge status={returnVerifiedBorrower.account_status} />}
                facts={
                  returnVerifiedBorrower.normalizedType === 'Student'
                    ? [
                        ['Student ID', returnVerifiedBorrower.member_id, true],
                        ['RFID', returnVerifiedBorrower.rfid_uid, true],
                        ['Department', returnVerifiedBorrower.department],
                        ['Type', 'Student']
                      ]
                    : [
                        ['Member ID', returnVerifiedBorrower.member_id, true],
                        ['Type', returnVerifiedBorrower.member_type],
                        ['Phone', returnVerifiedBorrower.phone_number, true],
                        ['Email', returnVerifiedBorrower.email]
                      ]
                }
              />
            )}
          </>
        )}
      </Step>

      <Step
        n={3}
        title="Check the book in"
        accent="leaf"
        last
        done={!!returnSuccess}
        description={
          isReturnVerified
            ? 'Check the slip, then check in. The loan closes and the copy goes back on the shelf.'
            : 'Check in once the book and the borrower’s identity both match.'
        }
      />
    </div>
  );

  const returnSlip = returnSuccess ? (
    <Slip
      kind="return"
      number={returnSuccess.transaction_id}
      book={{ title: returnSuccess.book_name, id: returnSuccess.book_id }}
      borrower={{ name: returnSuccess.borrower_name, type: 'Member', id: returnSuccess.borrower_id }}
      dates={[['Returned', formatDate(returnSuccess.return_date, true), true]]}
      stamp={{ label: 'Returned', detail: formatDate(returnSuccess.return_date) }}
      action={<SecondaryButton onClick={resetReturn}>Receive the next book</SecondaryButton>}
    />
  ) : (
    <Slip
      kind="return"
      number={activeBorrowingRecord?.transaction_id}
      book={
        returnBookDetails && {
          title: returnBookDetails.title,
          author: returnBookDetails.author,
          id: returnBookDetails.book_id
        }
      }
      borrower={
        activeBorrowingRecord && {
          name: activeBorrowingRecord.full_name,
          type: typeLabel(activeBorrowingRecord.member_type),
          id: activeBorrowingRecord.member_id,
          note: returnVerifiedBorrower ? 'Identity matched' : null
        }
      }
      dates={[
        ['Issued', activeBorrowingRecord ? formatDate(activeBorrowingRecord.issue_date) : null],
        [
          'Due back',
          activeBorrowingRecord
            ? `${formatDate(activeBorrowingRecord.due_date)}${late ? `, ${late} day${late > 1 ? 's' : ''} late` : ''}`
            : null
        ],
        ['Returned', isReturnVerified ? formatDate(new Date()) : null, true]
      ]}
      action={
        <div className="space-y-3">
          {returnConfirmError && <Notice>{returnConfirmError}</Notice>}
          <PrimaryButton
            accent="leaf"
            onClick={handleConfirmReturn}
            disabled={!isReturnVerified}
            loading={returnConfirmLoading}
          >
            {returnConfirmLoading ? 'Checking in…' : 'Check in book'}
          </PrimaryButton>
        </div>
      }
    />
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-10 flex flex-col gap-6 border-b border-rule md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h1 className="font-serif text-[2.25rem] leading-[1.1] font-medium tracking-[-0.01em] text-ink sm:text-[2.75rem]">
            {isBorrow ? 'Lend a book' : 'Take a book back'}
          </h1>
          <p className="mt-2 text-[0.9375rem] text-muted">
            {isBorrow
              ? 'Scan the copy, identify the borrower, and issue it on a slip.'
              : 'Scan the copy, confirm the person returning it, and check it in.'}
          </p>
        </div>

        <div role="tablist" aria-label="Desk mode" className="-mb-px flex gap-7">
          {tabs.map(({ id, label, icon: Icon, active }) => {
            const selected = operationMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => switchMode(id)}
                className={`inline-flex items-center gap-2 border-b-2 pb-3.5 text-[0.9375rem] font-semibold transition-colors md:pb-5 ${
                  selected ? active : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div key={operationMode} className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div role="tabpanel" className="min-w-0">
          {isBorrow ? borrowWorkflow : returnWorkflow}
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start">{isBorrow ? borrowSlip : returnSlip}</div>
      </div>
    </div>
  );
}
