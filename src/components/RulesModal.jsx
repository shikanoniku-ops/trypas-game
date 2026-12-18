import Modal from './ui/Modal';
import Button from './ui/Button';
import RulesContentNew from './RulesContentNew';

/** ルールの窓（タイトル画面とゲーム中の両方で使う）。中身は RulesContentNew。 */
const RulesModal = ({ open, onClose, closeLabel = 'ゲームにもどる' }) => (
    <Modal
        open={open}
        onClose={onClose}
        title="遊び方"
        width="520px"
        footer={
            <Button variant="primary" size="lg" block onClick={onClose}>
                {closeLabel}
            </Button>
        }
    >
        <RulesContentNew />
    </Modal>
);

export default RulesModal;
