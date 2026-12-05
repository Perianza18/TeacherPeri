import ImagesField from '../images/ImagesField'
import ProposalTextField from '../submissions/ProposalTextField'
import StepNumber from '../submissions/StepNumber'

export default function SolutionFields({ body, images, token, onBodyChange, onImagesChange, onUploading }) {
  return (
    <>
      <ProposalTextField solution rows={8} label="Solución" step={<StepNumber n={1} />} value={body} onChange={onBodyChange} />
      <ImagesField value={images} onChange={onImagesChange} onUploading={onUploading} token={token} step={2} />
    </>
  )
}
