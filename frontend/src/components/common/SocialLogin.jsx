import { FcGoogle } from "react-icons/fc";

const SocialLogin = () => {
    return (
        <div className=" my-6 grid grid-cols-1 gap-4">
            <button className="flex items-center justify-center w-full py-2.5 border border-gray-300 rounded-xl hover:bg-[#1F7A54] hover:text-white transition-colors font-semibold text-gray-700 text-sm">
                <FcGoogle className="h-5 w-5 mr-2" /> Google
            </button>
        </div>
    );
};

export default SocialLogin;
