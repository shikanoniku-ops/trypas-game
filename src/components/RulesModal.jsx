import Modal from './ui/Modal';
import Button from './ui/Button';
import RulesContentNew from './RulesContentNew';

/** ルールの窓（タイトル画面とゲーム中の両方で使う）。中身は RulesContentNew。 */
const RulesModal = ({ open, onClose }) => (
    <Modal
        open={open}
        onClose={onClose}
        eyebrow="Official Rulebook"
        title="遊び方"
        width="520px"
        footer={
            <Button variant="primary" block onClick={onClose}>
                CLOSE
            </Button>
        }
    >
        <RulesContentNew />
    </Modal>
);

export default RulesModal;
